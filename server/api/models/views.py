from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.parsers import MultiPartParser
from .models import TrainedModel
from api.models.util import load_model_and_encoder_by_id, load_latest_model_and_encoder
import pandas as pd
import io
from ml.train_utils import train_model_from_dataframe
import numpy as np

class ModelPredictView(APIView):
    def get(self, request):
        prediction = "it works"
        return Response({'prediction': prediction}, status=status.HTTP_200_OK)

    def post(self, request):
        data = request.data.get('data')
        if data is None:
            return Response({'error': 'No input data provided.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            sample = np.array(data, dtype=np.float32).reshape(1, -1)
            model, encoder = load_latest_model_and_encoder()
            prediction = model.predict(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = encoder.inverse_transform([class_id])[0]
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'prediction': predicted_letter}, status=status.HTTP_200_OK)

class ModelListView(APIView):
    def get(self, request):
        models = TrainedModel.objects.all().values('id', 'name')
        return Response({'models': list(models)}, status=status.HTTP_200_OK)

class ModelTrainView(APIView):
    parser_classes = [MultiPartParser]

    def post(self, request):
        csv_file = request.FILES.get('file')
        if not csv_file:
            return Response({'error': 'No CSV file uploaded.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            df = pd.read_csv(io.StringIO(csv_file.read().decode()))
            model_bytes, encoder_bytes = train_model_from_dataframe(df)
            TrainedModel.objects.create(
                name='latest_model',
                model_file=model_bytes,
                encoder_file=encoder_bytes
            )
            return Response({'message': 'Model trained and saved.'}, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

class ModelSelectView(APIView):
    def put(self, request, model_id):
        # logic here
        return Response({'message': f'Model {model_id} set as active.'}, status=status.HTTP_200_OK)

class ModelDeleteView(APIView):
    def delete(self, request, model_id):
        TrainedModel.objects.filter(id=model_id).delete()
        return Response({'message': f'Model {model_id} deleted.'}, status=status.HTTP_200_OK)

class ActiveModelPredictView(APIView):
    def post(self, request):
        data = request.data.get('data')
        model, encoder = load_latest_model_and_encoder()
        # logic here
        return Response({'prediction': 'result'}, status=status.HTTP_200_OK)