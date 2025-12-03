import cv2
import mediapipe as mp
import csv
import os
import math

output_file = "landmarks.csv"
# label = "Pointing"

label = input("Enter the landmark name:")

# if the dataset file does not exist prepare a new one
if not os.path.exists(output_file):
    with open(output_file, "w", newline="") as f:
        writer = csv.writer(f)
        header = []
        for i in range(21):
            for j in range(i + 1, 21):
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
            
            # getting points for base of index and pinky
            p1 = coords[5] # base of index finger
            p2 = coords[17] # base of pinky finger

            # calculating euclidean distance
            # formula: sqrt((x2-x1)^2 + (y2-y1)^2 + (z2-z1)^2)
            dx_squared = (p2[0] - p1[0]) **2
            dy_squared = (p2[1] - p1[1]) **2
            dz_squared = (p2[2] - p1[2]) **2
            hand_width = math.sqrt(dx_squared + dy_squared + dz_squared)
            for i in range(21):
                xi, yi, zi = coords[i]
                for j in range(i + 1, 21):
                    xj, yj, zj = coords[j]
                    vectors.extend([(xj - xi) / hand_width, (yj - yi) / hand_width, (zj - zi) / hand_width])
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

