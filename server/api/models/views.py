from django.core.files.base import ContentFile
from django.contrib.auth import get_user
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from .models import TrainedModel, UserPrediction
from api.models.util import load_model_and_encoder_by_id, load_latest_model_and_encoder, prep_data_for_model
import pandas as pd
import io
from ml.train_utils import train_model_from_dataframe
import numpy as np
from datetime import datetime
import torch
import traceback

class ModelPredictView(APIView):
    def get(self, request):
        prediction = "it works"
        return Response({'prediction': prediction}, status=status.HTTP_200_OK)

    def post(self, request):
        landmarks = request.data.get('data')
        target_letter = request.data.get('target')

        if landmarks is None:
            return Response({'error': 'No input data provided.'}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            sample = prep_data_for_model(landmarks)
            model, encoder = load_latest_model_and_encoder()
            sample = np.stack(sample)
            sample = torch.tensor(sample, dtype=torch.float32).unsqueeze(0)

            with torch.no_grad():
                outputs = model(sample)
                probs = torch.nn.functional.softmax(outputs, dim=1)[0]
                class_id = int(torch.argmax(probs))
                label_encoder = encoder['label_encoder']
                predicted_letter = label_encoder.inverse_transform([class_id])[0]
                confidence_score = float(probs[class_id])

            # save prediction to stats table
            user = get_user(request)
            UserPrediction.objects.create({
                model: TrainedModel.objects.filter(is_active=True).first(),
                predicted_letter: predicted_letter,
                target_letter: target_letter,
                confidence_score: confidence_score,
                user: user.id
            })

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'prediction': predicted_letter, 'confidence_score': confidence_score}, status=status.HTTP_200_OK)

class ModelListView(APIView):
    def get(self, request):
        models = TrainedModel.objects.all().values('id', 'name', 'is_active')
        return Response({'models': list(models)}, status=status.HTTP_200_OK)

class ModelRetrainView(APIView):
    parser_classes = [MultiPartParser]

    def post(self, request, model_id):
        print(f"DEBUG: Starting retrain for Model {model_id}")

        # get the existing model
        try:
            existing_model = TrainedModel.objects.get(id=model_id)
        except TrainedModel.DoesNotExist:
            return Response({'error': 'Model not found.'}, status=status.HTTP_404_NOT_FOUND)

        #get the  new csv file
        new_csv_file = request.FILES.get('file')
        if not new_csv_file:
            return Response({'error': 'No CSV file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            print("DEBUG: Reading NEW CSV...")
            df_new = pd.read_csv(io.StringIO(new_csv_file.read().decode('utf-8')))
            print(f"DEBUG: New CSV loaded. Rows: {len(df_new)}") 
            
            #get existing history and combine
            if existing_model.csv_file:
                print("DEBUG: Found existing history file. Attempting to read...") 
                
                try:
                    with existing_model.csv_file.open('rb') as f:
                        old_content = f.read().decode('utf-8')
                        df_old = pd.read_csv(io.StringIO(old_content))
                    print(f"DEBUG: Old CSV loaded. Rows: {len(df_old)}") 
                    
                    df_combined = pd.concat([df_old, df_new], ignore_index=True)
                except Exception as file_error:
                    print(f"DEBUG: Failed to read old file: {file_error}")

                    df_combined = df_new
            else:
                print("DEBUG: No history file found. Starting fresh.")
                df_combined = df_new

            print(f"DEBUG: Combined Data Rows: {len(df_combined)}")

            if "label" not in df_combined.columns:
                return Response({'error': 'CSV must include a "label" column.'}, status=400)

            epochs = int(request.data.get("epochs", 10))

            #train
            print("DEBUG: Starting Training...")
            model_bytes, encoder_bytes = train_model_from_dataframe(df_combined, epochs=epochs)
            print("DEBUG: Training Finished.")

            #save results
            existing_model.model_file = model_bytes
            existing_model.encoder_file = encoder_bytes
            
            print("DEBUG: Saving new CSV history...")
            new_csv_content = df_combined.to_csv(index=False)
            timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
            
            #save the combined file
            existing_model.csv_file.save(f"combined_data_{timestamp}.csv", ContentFile(new_csv_content))
            
            existing_model.name = f"{existing_model.name.split('_retrained')[0]}_retrained_{timestamp}"
            existing_model.save()
            print("DEBUG: Saved successfully.")

            return Response({
                "message": "Model retrained successfully",
                "total_samples": len(df_combined),
                "epochs": epochs,
            }, status=200)

        except Exception as e:
            print(f"DEBUG: CRITICAL ERROR: {str(e)}")
            traceback.print_exc()
            return Response({'error': str(e)}, status=400)

class ModelTrainView(APIView):
    parser_classes = [MultiPartParser]

    def post(self, request):
        csv_file = request.FILES.get('file')
        if not csv_file:
            return Response({'error': 'No CSV file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            #read CSV content
            file_content = csv_file.read().decode()
            df = pd.read_csv(io.StringIO(file_content))
            
            if 'label' not in df.columns:
                 return Response({'error': 'CSV must contain "label" column'}, status=400)

            num_classes = df['label'].nunique()
            epochs = int(request.data.get('epochs', 10))

            timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
            model_name = f"asl_model_{num_classes}classes_{epochs}epochs_{timestamp}"

            #train
            model_bytes, encoder_bytes = train_model_from_dataframe(df, epochs=epochs)

            new_model = TrainedModel(
                name=model_name,
                model_file=model_bytes,
                encoder_file=encoder_bytes
            )
            
            #save initial csv so we can use later
            new_model.csv_file.save(f"initial_data_{timestamp}.csv", ContentFile(file_content))
            new_model.save()

            return Response({
                'message': f'Model trained and saved as {model_name}.',
                'total_samples': len(df),
                'epochs': epochs,}, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class ModelSelectView(APIView):
    def put(self, request, model_id):
        try:
            TrainedModel.objects.update(is_active=False)
            updated = TrainedModel.objects.filter(id=model_id).update(is_active=True)
            if updated == 0:
                return Response({'error': 'Model not found.'}, status=status.HTTP_404_NOT_FOUND)
            else:
                return Response({'message': f'Model {model_id} set as active.'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class ModelDeleteView(APIView):
    def delete(self, request, model_id):
        TrainedModel.objects.filter(id=model_id).delete()
        return Response({'message': f'Model {model_id} deleted.'}, status=status.HTTP_200_OK)
    
class ActiveModelCheckView(APIView):
    def get(self, request):
        exists = TrainedModel.objects.filter(is_active=True).exists()
        return Response({'active_exists': exists}, status=status.HTTP_200_OK)
