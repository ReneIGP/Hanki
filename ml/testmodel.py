import pandas as pd
import numpy as np
import tensorflow as tf
from sklearn.preprocessing import LabelEncoder
import pickle
import argparse
import os
# --- ARGS ---
parser = argparse.ArgumentParser(description="Evaluate ASL model on new data.")
parser.add_argument("--data", type=str, required=True, help="Path to the NEW CSV file for testing")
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

# load and Preprocess the New Data
print(f"Loading new test data from: {args.data}")
data = pd.read_csv(args.data)

# separate features and labels
X_new = data.drop("label", axis=1).values
y_new_text = data["label"].values

# transform text labels to numbers
y_new = label_encoder.transform(y_new_text)

# running evaluation
print("Evaluating...")
loss, acc = model.evaluate(X_new, y_new, verbose=1)

print("-" * 30)
print(f"New Data Accuracy: {acc * 100:.2f}%")
print(f"New Data Loss:     {loss:.4f}")
print("-" * 30)
