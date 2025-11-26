import json
from channels.generic.websocket import AsyncWebsocketConsumer
import numpy as np
import tensorflow as tf
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), '../../../ml/models/asl_model_26classes_30epochs_2025-11-20_20-14-46.keras')
model = tf.keras.models.load_model(MODEL_PATH)
classes = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']

class PredictConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()

    async def disconnect(self, close_code):
        pass

    async def receive(self, text_data):
        try:
            data = json.loads(text_data).get('data')
            sample = np.array(data, dtype=np.float32).reshape(1, -1)
            prediction = model.predict(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = classes[class_id]
            await self.send(text_data=json.dumps({'prediction': predicted_letter}))
        except Exception as e:
            await self.send(text_data=json.dumps({'error': str(e)}))