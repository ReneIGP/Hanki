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
from datetime import datetime

# api/models/predict/
class ModelPredictView(APIView):
    def get(self, request):
        prediction = "it works"
        return Response({'prediction': prediction}, status=status.HTTP_200_OK)

    # TODO: i don't know how it looks in python, but i would create an interface for the data we are sending in-between the client and server
    def post(self, request):
        data = request.data.get('data')
        if data is None:
            return Response({'error': 'No input data provided.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            landmarks = np.array([[lm['x'], lm['y'], lm['z']] for lm in data], dtype=np.float32)

            coords = [(lm[0], lm[1], lm[2]) for lm in landmarks]
            vectors = []
            for i in range(21):
                xi, yi, zi = coords[i]
                for j in range(21):
                    xj, yj, zj = coords[j]
                    vectors.extend([xj - xi, yj - yi, zj - zi])
            sample = np.array(vectors, dtype=np.float32).reshape(1, -1)

            model, encoder = load_latest_model_and_encoder()
            prediction = model.predict(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = encoder.inverse_transform([class_id])[0]
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'prediction': predicted_letter}, status=status.HTTP_200_OK)

# api/models/
class ModelListView(APIView):
    def get(self, request):
        models = TrainedModel.objects.all().values('id', 'name')
        return Response({'models': list(models)}, status=status.HTTP_200_OK)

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

# api/models/select/
class ModelSelectView(APIView):
    def put(self, request, model_id):
        # TODO: add logic here, then change the behaviour of the ModelPredictView!!!
        return Response({'message': f'Model {model_id} set as active.'}, status=status.HTTP_200_OK)

# api/models/<int:model_id>/
class ModelDeleteView(APIView):
    def delete(self, request, model_id):
        TrainedModel.objects.filter(id=model_id).delete()
        return Response({'message': f'Model {model_id} deleted.'}, status=status.HTTP_200_OK)
