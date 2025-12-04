import os
import cv2
import mediapipe as mp
import numpy as np
import tensorflow as tf
import pickle
import argparse

parser = argparse.ArgumentParser(description="ASL landmark classifier app.")
parser.add_argument("--models_dir", type=str, default="models", help="Directory containing models (default: models)")
args = parser.parse_args()

models_path = args.models_dir

# List all .keras models in the models folder, sorted from newest to oldest (TODO: change it to sort by date by filename later)
model_files = [f for f in os.listdir(models_path) if f.endswith('.keras')]
model_files.sort(key=lambda f: os.path.getmtime(os.path.join(models_path, f)), reverse=True)
if not model_files:
    print("No models found in the 'models' folder.")
    exit(1)

print("Available models:")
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


print(selected_idx)
print(model_files)
print(model_files[selected_idx])
model_file = model_files[selected_idx]
model = tf.keras.models.load_model(os.path.join(models_path, model_file))

encoder_file = model_file.replace('.keras', '_label_encoder.pkl')
encoder_path = os.path.join(models_path, encoder_file)
with open(encoder_path, "rb") as f:
    label_encoder = pickle.load(f)
classes = list(label_encoder.classes_)

# mediapipe setup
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

while True:
    ok, frame = cap.read()
    if not ok:
        break

    img_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = hands.process(img_rgb)

    predicted_letter = ""
    confidence_score = 0.0

    if results.multi_hand_landmarks:
        for hand_landmarks in results.multi_hand_landmarks:
            mp_draw.draw_landmarks(frame, hand_landmarks, mp_hands.HAND_CONNECTIONS)

            coords = [(lm.x, lm.y, lm.z) for lm in hand_landmarks.landmark]
            print("---------------------\n")
            print(coords)
            print("---------------------\n")

            vectors = []
            for i in range(21):
                xi, yi, zi = coords[i]
                for j in range(i + 1, 21):
                    xj, yj, zj = coords[j]
                    vectors.extend([xj - xi, yj - yi, zj - zi])
            sample = np.array(vectors, dtype=np.float32).reshape(1, -1)

            prediction = model.predict(sample, verbose=0)
            class_id = int(np.argmax(prediction))
            predicted_letter = classes[class_id]
            confidence_score = float(np.max(prediction))

    
    display_text = f"Pred: {predicted_letter} ({confidence_score:.2f})"
    
    # Change color based on confidence (Green > 0.8, else Red)
    text_color = (0, 255, 0) if confidence_score > 0.8 else (0, 0, 255)
    
    cv2.putText(frame, display_text,
                (20, 50), cv2.FONT_HERSHEY_SIMPLEX,
                1.3, text_color, 3)

    cv2.imshow("app", frame)

    if cv2.waitKey(1) == 27:
        break

cap.release()
cv2.destroyAllWindows()