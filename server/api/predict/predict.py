from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

import tensorflow as tf
import numpy as np
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), '../../../ml/models/asl_model_26classes_30epochs_2025-11-20_20-14-46.keras')
model = tf.keras.models.load_model(MODEL_PATH)

class PredictView(APIView):
    def get(self, request):
        prediction = "it works"
        return Response({'prediction': prediction}, status=status.HTTP_200_OK)

    def post(self, request):
        predicted_letter = ""
        classes = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']
        data = request.data.get('data')
        if data is None:
            return Response({'error': 'No input data provided.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            sample = np.array(data, dtype=np.float32).reshape(1, -1)
            prediction = model.predict(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = classes[class_id]
        except Exception as e:
            return Response({'error', str(e)}, status=status.HTTP_400_BAD_REQUEST)

        return Response({'prediction', predicted_letter}, status=status.HTTP_200_OK)
