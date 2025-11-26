import os
import cv2
import mediapipe as mp
import numpy as np
import argparse
import asyncio
import websockets
import json

parser = argparse.ArgumentParser(description="ASL landmark classifier app.")
parser.add_argument("--models_dir", type=str, default="models", help="Directory containing models (default: models)")
parser.add_argument("--ws_url", type=str, default="ws://localhost:8000/ws/prediction/", help="WebSocket server URL")
args = parser.parse_args()

models_path = args.models_dir
ws_url = args.ws_url

model_files = [f for f in os.listdir(models_path) if f.endswith('.keras')]
model_files.sort(key=lambda f: os.path.getmtime(os.path.join(models_path, f)), reverse=True)
if not model_files:
    print("No models found in the 'models' folder.")
    exit(1)

for idx, fname in enumerate(model_files, start=1):
    print(f"{idx}: {fname}")

selected = input(f"Select model by number (1-{len(model_files)}): ")
try:
    selected_idx = int(selected) - 1
    if selected_idx < 0 or selected_idx >= len(model_files):
        raise ValueError
except ValueError:
    print("Invalid selection.")
    exit(1)

mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)
mp_draw = mp.solutions.drawing_utils

cap = cv2.VideoCapture(0)
print("Press ESC to stop the program")

async def predict_via_websocket(sample):
    async with websockets.connect(ws_url) as websocket:
        await websocket.send(json.dumps({"data": sample.tolist()}))
        response = await websocket.recv()
        result = json.loads(response)
        return result.get("prediction", "")

async def main():
    while True:
        ok, frame = cap.read()
        if not ok:
            break

        img_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = hands.process(img_rgb)

        predicted_letter = ""

        if results.multi_hand_landmarks:
            for hand_landmarks in results.multi_hand_landmarks:
                mp_draw.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)

                coords = [(lm.x, lm.y, lm.z) for lm in hand_landmarks.landmark]
                vectors = []
                for i in range(21):
                    xi, yi, zi = coords[i]
                    for j in range(21):
                        xj, yj, zj = coords[j]
                        vectors.extend([xj - xi, yj - yi, zj - zi])
                sample = np.array(vectors, dtype=np.float32).reshape(1, -1)

                try:
                    predicted_letter = await predict_via_websocket(sample)
                except Exception as e:
                    predicted_letter = f"Error: {e}"

        cv2.putText(frame, "Sign Prediction: " + predicted_letter,
                    (20, 50), cv2.FONT_HERSHEY_SIMPLEX,
                    1.3, (0, 255, 0), 3)

        cv2.imshow("app", frame)

        if cv2.waitKey(1) == 27:
            break

    cap.release()
    cv2.destroyAllWindows()

if __name__ == "__main__":
    asyncio.run(main())