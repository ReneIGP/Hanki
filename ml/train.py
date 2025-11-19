import os
from datetime import datetime
import pandas as pd
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import pickle

# CHANGE THE BELOW BEFORE RUNNING PLS
epochs = 30
data = pd.read_csv("landmarks.csv")
models_dir = "models"

features = data.drop("label", axis=1).values
labels = data["label"].values

# encode labels to numbers
label_encoder = LabelEncoder()
labels_num = label_encoder.fit_transform(labels)

num_classes = len(set(labels))

X_train, X_test, y_train, y_test = train_test_split(
    features, labels_num, test_size=0.2, random_state=42, shuffle=True
)

model = tf.keras.Sequential()
model.add(tf.keras.layers.Input(shape=(1323,)))  # 21 landmarks x 3 coords
model.add(tf.keras.layers.Dense(128, activation="relu"))
model.add(tf.keras.layers.Dense(64, activation="relu"))
model.add(tf.keras.layers.Dense(len(label_encoder.classes_), activation="softmax"))

model.compile(
    optimizer="adam",
    loss="sparse_categorical_crossentropy",
    metrics=["accuracy"]
)

model.summary()

history = model.fit(
    X_train, y_train,
    epochs=30,
    batch_size=32,
    validation_data=(X_test, y_test)
)

test_loss, test_acc = model.evaluate(X_test, y_test)
print("Test accuracy:", round(test_acc, 4))

os.makedirs(models_dir, exist_ok=True)
timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
model_path = f"{models_dir}/asl_model_{num_classes}classes_{epochs}epochs_{timestamp}.keras"
model.save(model_path)
print("Saved: ", model_path)

encoder_path = model_path.replace('.keras', '_label_encoder.pkl')
with open(encoder_path, "wb") as f:
    pickle.dump(label_encoder, f)
print("Saved label encoder:", encoder_path)
