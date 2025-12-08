from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from .models import TrainedModel
from api.models.util import load_model_and_encoder_by_id, load_latest_model_and_encoder, prep_data_for_model
import pandas as pd
import io
from ml.train_utils import train_model_from_dataframe
import numpy as np
from datetime import datetime
import torch

class ModelPredictView(APIView):
    def get(self, request):
        prediction = "it works"
        return Response({'prediction': prediction}, status=status.HTTP_200_OK)

    # TODO: i don't know how it looks in python, but i would create an interface for the data we are sending in-between the client and server
    def post(self, request):
        landmarks = request.data.get('data')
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

        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'prediction': predicted_letter}, status=status.HTTP_200_OK)

# TODO: rene: add to admin panel
# api/models/
class ModelListView(APIView):
    def get(self, request):
        models = TrainedModel.objects.all().values('id', 'name')
        return Response({'models': list(models)}, status=status.HTTP_200_OK)

# TODO: dler: add retraining of a chosed model
# so something like api/models/<model_id>/retrain

# TODO: rene: add to admin panel
# api/models/train/
class ModelTrainView(APIView):
    parser_classes = [MultiPartParser]

    def post(self, request):
        csv_file = request.FILES.get('file')
        if not csv_file:
            return Response({'error': 'No CSV file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            df = pd.read_csv(io.StringIO(csv_file.read().decode()))
            num_classes = df['label'].nunique() if 'label' in df.columns else 0
            epochs = int(request.data.get('epochs', 10)) # TODO: change this later, I copied it mostly from the ml MVP

            timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
            model_name = f"asl_model_{num_classes}classes_{epochs}epochs_{timestamp}"

            model_bytes, encoder_bytes = train_model_from_dataframe(df, epochs=epochs)
            TrainedModel.objects.create(
                name=model_name,
                model_file=model_bytes,
                encoder_file=encoder_bytes
            )
            return Response({'message': f'Model trained and saved as {model_name}.'}, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

# TODO: rene: add to admin panel
# api/models/<int:model_id>/select/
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

# TODO: rene: add to admin panel
# api/models/<int:model_id>/
class ModelDeleteView(APIView):
    def delete(self, request, model_id):
        TrainedModel.objects.filter(id=model_id).delete()
        return Response({'message': f'Model {model_id} deleted.'}, status=status.HTTP_200_OK)
