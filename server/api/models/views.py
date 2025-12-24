from django.core.files.base import ContentFile
from rest_framework import status
from rest_framework.response import Response
from rest_framework.decorators import api_view, parser_classes, permission_classes
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from .models import TrainedModel, Label, UserLabel
from api.models.util import load_latest_model_and_encoder, prep_data_for_model
import pandas as pd
import io
from ml.train_utils import train_model_from_dataframe
import numpy as np
from datetime import datetime
import torch
from sklearn.model_selection import train_test_split
from sklearn.metrics import precision_score, recall_score, f1_score, accuracy_score, confusion_matrix, classification_report
import pickle

def get_timestamp():
    return datetime.now().strftime("%Y-%m-%d_%H-%M-%S")

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def predictGesture(request):
    landmarks = request.data.get("data")

    # goal here is an optional body parameter, if it is not passed then the prediction stats are not saved
    goal = request.data.get("goal")

    if landmarks is None:
        return Response({"error": "No input data provided."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        model, encoder = load_latest_model_and_encoder()

        sample = prep_data_for_model(landmarks)
        sample = np.stack(sample)
        sample = torch.tensor(sample, dtype=torch.float32).unsqueeze(0)

        with torch.no_grad():
            outputs = model(sample)
            probs = torch.nn.functional.softmax(outputs, dim=1)[0]
            class_id = int(torch.argmax(probs))
            label_encoder = encoder['label_encoder']
            predicted_letter = label_encoder.inverse_transform([class_id])[0]
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    if goal is not None:
        try:
            is_correct = (str(goal).strip().lower() == str(predicted_letter).strip().lower())

            label_obj, _ = Label.objects.get_or_create(name=goal)
            user_label, created = UserLabel.objects.get_or_create(
                user=request.user,
                label=label_obj,
                defaults={"correct": 0, "total": 0}
            )
            user_label.total += 1
            if is_correct:
                user_label.correct += 1
            user_label.save()
        except Exception as e:
            return Response({"error": f"Prediction save failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response({"prediction": predicted_letter}, status=status.HTTP_200_OK)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def getAllModels(request):
    try:
        models = TrainedModel.objects.all().values("id", "name", "is_active", "precision", "recall", "f1_score", "accuracy", "confusion_matrix")
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response({"models": list(models)}, status=status.HTTP_200_OK)

@api_view(["POST"])
@parser_classes([MultiPartParser])
@permission_classes([IsAuthenticated])
def trainNewModel(request):
    csv_file = request.FILES.get("file")

    if not csv_file:
        return Response({"error": "No CSV file uploaded."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        file_content = csv_file.read().decode()
        df = pd.read_csv(io.StringIO(file_content))

        if "label" not in df.columns:
            return Response({"error": "CSV must contain 'label' column"}, status=status.HTTP_400_BAD_REQUEST)

        train_df, test_df = train_test_split(
            df, test_size=0.2, random_state=42, stratify=df["label"]
        )
        timestamp = get_timestamp()
        num_classes = df['label'].nunique()
        epochs = int(request.data.get("epochs", 10))

        model_name = f"{timestamp}_model_{num_classes}classes_{epochs}_epochs"
        model_bytes, encoder_bytes, model = train_model_from_dataframe(train_df, epochs=epochs)

        x_test = test_df.drop("label", axis=1).values
        x_test = x_test.reshape(-1, 30, 630)
        x_test_tensor = torch.tensor(x_test, dtype=torch.float32)
        y_test = test_df["label"].values
        model.eval()

        with torch.no_grad():
            outputs = model(x_test_tensor)
            y_pred_indices = torch.argmax(outputs, dim=1).cpu().numpy()

        label_encoder = pickle.loads(encoder_bytes)['label_encoder']
        y_pred = label_encoder.inverse_transform(y_pred_indices)

        precision = precision_score(y_true=y_test, y_pred=y_pred, average="weighted", zero_division=0)
        recall = recall_score(y_true=y_test, y_pred=y_pred, average="weighted", zero_division=0)
        f1 = f1_score(y_true=y_test, y_pred=y_pred, average="weighted", zero_division=0)
        accuracy = accuracy_score(y_true=y_test, y_pred=y_pred)
        conf_matrix = (confusion_matrix(y_true=y_test, y_pred=y_pred)).tolist()
        class_report = classification_report(y_true=y_test, y_pred=y_pred, output_dict=True)
        models_cnt = TrainedModel.objects.count()

        new_model = TrainedModel(
            name=model_name,
            model_file=model_bytes,
            encoder_file=encoder_bytes,
            precision=precision,
            recall=recall,
            f1_score=f1,
            accuracy=accuracy,
            confusion_matrix=conf_matrix,
            classification_report=class_report,
            is_active=(models_cnt == 0)
        )
        new_model.csv_file.save(f"{timestamp}_initial_data.csv", ContentFile(file_content))
        new_model.save()

        return Response({
            "message": f"Model trained and saved as: {model_name}",
            "total_samples": len(df),
            "epochs": epochs,
            "precision": precision,
            "recall": recall,
            "f1_score": f1,
            "accuracy": accuracy,
            "confussion_matrix": conf_matrix,
            "classification_report": class_report,
        }, status=status.HTTP_201_CREATED)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

@api_view(["POST"])
@parser_classes([MultiPartParser])
@permission_classes([IsAuthenticated])
def retrainModelById(request, model_id):
    try:
        existing_model = TrainedModel.objects.get(id=model_id)
    except TrainedModel.DoesNotExist:
        return Response({"error": "Model not found."}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    new_csv_file = request.FILES.get("file")
    if not new_csv_file:
        return Response({"error": "Missing CSV file."}, status=status.HTTP_400_BAD_REQUEST)

    try:
        df_new = pd.read_csv(io.StringIO(new_csv_file.read().decode("utf-8")))
        if existing_model.csv_file:
            try:
                with existing_model.csv_file.open("rb") as f:
                    old_content = f.read().decode("utf-8")
                    df_old = pd.read_csv(io.StringIO(old_content))
                df_combined = pd.concat([df_old, df_new], ignore_index=True)
            except Exception as e:
                print(f"Exception thrown in retrainModelById: {str(e)}")
                df_combined = df_new
        else:
            df_combined = df_new

        if "label" not in df_combined.columns:
            return Response({"error": "CSV file missing 'label' column"}, status=status.HTTP_400_BAD_REQUEST)

        train_df, test_df = train_test_split(
            df_combined, test_size=0.2, random_state=42, stratify=df_combined["label"]
        )
        timestamp = get_timestamp()
        num_classes = df_combined['label'].nunique()
        epochs = int(request.data.get("epochs", 10))

        model_name = f"{timestamp}_model_{num_classes}classes_{epochs}_epochs"
        model_bytes, encoder_bytes, model = train_model_from_dataframe(train_df, epochs=epochs)

        x_test = test_df.drop("label", axis=1).values
        x_test = x_test.reshape(-1, 30, 630)
        x_test_tensor = torch.tensor(x_test, dtype=torch.float32)
        y_test = test_df["label"].values
        model.eval()

        with torch.no_grad():
            outputs = model(x_test_tensor)
            y_pred_indices = torch.argmax(outputs, dim=1).cpu().numpy()

        label_encoder = pickle.loads(encoder_bytes)['label_encoder']
        y_pred = label_encoder.inverse_transform(y_pred_indices)

        precision = precision_score(y_true=y_test, y_pred=y_pred, average="weighted", zero_division=0)
        recall = recall_score(y_true=y_test, y_pred=y_pred, average="weighted", zero_division=0)
        f1 = f1_score(y_true=y_test, y_pred=y_pred, average="weighted", zero_division=0)
        accuracy = accuracy_score(y_true=y_test, y_pred=y_pred)
        conf_matrix = (confusion_matrix(y_true=y_test, y_pred=y_pred)).tolist()
        class_report = classification_report(y_true=y_test, y_pred=y_pred, output_dict=True)

        new_csv_content = df_combined.to_csv(index=False)

        new_model = TrainedModel(
            name=model_name,
            model_file=model_bytes,
            encoder_file=encoder_bytes,
            precision=precision,
            recall=recall,
            f1_score=f1,
            accuracy=accuracy,
            confusion_matrix=conf_matrix,
            classification_report=class_report,
            previous_model=existing_model
        )
        new_model.csv_file.save(f"{timestamp}_combined_data.csv", ContentFile(new_csv_content))
        new_model.save()

        return Response({
            "message": "Model retrained successfully",
            "new_model_id": new_model.id,
            "total_samples": len(df_combined),
            "epochs": epochs,
            "precision": precision,
            "recall": recall,
            "f1_score": f1,
            "accuracy": accuracy,
            "confusion_matrix": conf_matrix,
            "classification_report": class_report,
            "previous_model_id": existing_model.id
        }, status=status.HTTP_201_CREATED)

    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(["PUT"])
@permission_classes([IsAuthenticated])
def selectModelById(request, model_id):
    try:
        TrainedModel.objects.update(is_active=False)
        updated = TrainedModel.objects.filter(id=model_id).update(is_active=True)
        if updated == 0:
            return Response({"error": "Model not found."}, status=status.HTTP_404_NOT_FOUND)
        else:
            return Response({"message": f"Model {model_id}  set as active."}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def deleteModelById(request, model_id):
    try:
        model_to_delete = TrainedModel.objects.get(id=model_id)
        previous_model = model_to_delete.previous_model
        TrainedModel.objects.filter(previous_model=model_to_delete).update(previous_model=previous_model)
        model_to_delete.delete()
    except TrainedModel.DoesNotExist:
        return Response({"error": "Model not found."}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    return Response({"message": f"Model {model_id} deleted."}, status=status.HTTP_200_OK)


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def getActiveModel(request):
    active = TrainedModel.objects.filter(is_active=True).first()
    active_id = active.id if active else None
    return Response({"active_model_id": active_id}, status=status.HTTP_200_OK)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
# TODO: we should be cacheing this
def getCurrentActiveLabels(request):
    try:
        model, encoder = load_latest_model_and_encoder()
        label_enconder = encoder['label_encoder']
        labels = label_enconder.classes_.tolist()
        return Response({"labels": labels}, status=status.HTTP_200_OK)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
