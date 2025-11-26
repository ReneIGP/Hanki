import json
from channels.generic.websocket import AsyncWebsocketConsumer
import numpy as np
import os
from asgiref.sync import sync_to_async

from api.prediction.util import load_latest_model_and_encoder


class PredictConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()

    async def disconnect(self, close_code):
        pass

    async def receive(self, text_data):
        try:
            data = json.loads(text_data).get('data')
            sample = np.array(data, dtype=np.float32).reshape(1, -1)
            # TODO: this needs to be cached later
            model, encoder = await sync_to_async(load_latest_model_and_encoder)()
            prediction = await sync_to_async(model.predict)(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = await sync_to_async(encoder.inverse_transform)([class_id])
            await self.send(text_data=json.dumps({'prediction': predicted_letter[0]}))
        except Exception as e:
            await self.send(text_data=json.dumps({'error': str(e)}))