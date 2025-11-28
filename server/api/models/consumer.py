import json
from channels.generic.websocket import AsyncWebsocketConsumer
import numpy as np
import os
from asgiref.sync import sync_to_async

from api.models.util import load_latest_model_and_encoder, load_model_and_encoder_by_id


class ModelPredictConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        await self.accept()

    async def disconnect(self, close_code):
        pass

    async def receive(self, text_data):
        # TODO: the logic could be cut out, the same logic is also on the endpoint
        try:
            data_json = json.loads(text_data)
            landmarks = data_json.get('data')
            model_id = data_json.get('model_id')

            landmarks_arr = np.array([[lm['x'], lm['y'], lm['z']] for lm in landmarks], dtype=np.float32)

            coords = [(lm[0], lm[1], lm[2]) for lm in landmarks_arr]
            vectors = []
            for i in range(21):
                xi, yi, zi = coords[i]
                for j in range(21):
                    xj, yj, zj = coords[j]
                    vectors.extend([xj - xi, yj - yi, zj - zi])
            sample = np.array(vectors, dtype=np.float32).reshape(1, -1)

            if model_id is not None:
                model, encoder = await sync_to_async(load_model_and_encoder_by_id)(model_id)
            else:
                model, encoder = await sync_to_async(load_latest_model_and_encoder)()
            prediction = await sync_to_async(model.predict)(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = await sync_to_async(encoder.inverse_transform)([class_id])
            await self.send(text_data=json.dumps({'prediction': predicted_letter[0]}))
        except Exception as e:
            await self.send(text_data=json.dumps({'error': str(e)}))