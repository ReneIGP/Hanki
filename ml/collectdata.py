import cv2
import mediapipe as mp
import csv
import os

output_file = "landmarks.csv"
# label = "Pointing"

label = input("Enter the landmark name:")
labels_file = "labels.txt"
if not os.path.exists(labels_file):
    with open(labels_file, "w") as f:
        f.write(label + "\n")
else:
    with open(labels_file, "r+") as f:
        labels = [l.strip() for l in f.readlines()]
        if label not in labels:
            f.write(label + "\n")

# if the dataset file does not exist prepare a new one
if not os.path.exists(output_file):
    with open(output_file, "w", newline="") as f:
        writer = csv.writer(f)
        header = []
        for i in range(21):
            for j in range(21):
                header.append(f"dx_{i}_{j}")
                header.append(f"dy_{i}_{j}")
                header.append(f"dz_{i}_{j}")
        header.append("label")
        writer.writerow(header)

# mediapipe config stuff
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

# draw the landmarks
mp_draw = mp.solutions.drawing_utils

# just videocapture from the default cadmera
cap = cv2.VideoCapture(0)

print("Press SPACE to save the landmark")
print("Press ESC to quit")

# for keeping track of how many datapoints we collected
counter = 0

while True:
    ret, frame = cap.read()
    if not ret:
        print("Failed to grab frame")
        break

    img_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
    results = hands.process(img_rgb)

    landmark_vectors = None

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
            landmark_vectors = vectors

    cv2.imshow("collectdata", frame)
    key = cv2.waitKey(1)

    if key == 32:
        if landmark_vectors is not None:
            with open(output_file, "a", newline="") as f:
                writer = csv.writer(f)
                writer.writerow(landmark_vectors + [label])
            print(" | Saved sample for label:", label, " | Sample number: ", counter)
            counter = counter + 1
        else:
            print("No hand detected")
    if key == 27:
        break

cap.release()
cv2.destroyAllWindows()

