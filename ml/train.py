import os
from datetime import datetime
import pandas as pd
import numpy as np
import tensorflow as tf
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import pickle
import argparse

parser = argparse.ArgumentParser(description="Train ASL landmark classifier.")
parser.add_argument("--epochs", type=int, default=30, help="Number of training epochs (default: 30)")
parser.add_argument("--data", type=str, default="landmarks.csv", help="Path to CSV data file (default: landmarks.csv)")
parser.add_argument("--models_dir", type=str, default="models", help="Directory to save models (default: models)")
parser.add_argument("--batch_size", type=int, default=32, help="Batch size for training (default: 32)")
parser.add_argument("--test_size", type=float, default=0.2, help="Test set fraction (default: 0.2)")
args = parser.parse_args()

epochs = args.epochs
data = pd.read_csv(args.data)
models_dir = args.models_dir
batch_size = args.batch_size
test_size = args.test_size

features = data.drop("label", axis=1).values
labels = data["label"].values

# encode labels to numbers
label_encoder = LabelEncoder()
labels_num = label_encoder.fit_transform(labels)

num_classes = len(set(labels))

X_train, X_test, y_train, y_test = train_test_split(
    features, labels_num, test_size=test_size, random_state=42, shuffle=True, stratify=labels_num
)
# variable to dynamically get the num of features from the data
input_shape = features.shape[1]

model = tf.keras.Sequential()
model.add(tf.keras.layers.Input(shape=(input_shape,))) 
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
    epochs=epochs,
    batch_size=batch_size,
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
