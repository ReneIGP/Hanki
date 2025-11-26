import tensorflow as tf
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
import tempfile
import pickle

def train_model_from_dataframe(df, epochs=30, batch_size=32, test_size=0.2):
    features = df.drop("label", axis=1).values
    labels = df["label"].values

    label_encoder = LabelEncoder()
    labels_num = label_encoder.fit_transform(labels)

    X_train, X_test, y_train, y_test = train_test_split(
        features, labels_num, test_size=test_size, random_state=42, shuffle=True
    )

    model = tf.keras.Sequential([
        tf.keras.layers.Input(shape=(features.shape[1],)),
        tf.keras.layers.Dense(128, activation="relu"),
        tf.keras.layers.Dense(64, activation="relu"),
        tf.keras.layers.Dense(len(label_encoder.classes_), activation="softmax")
    ])

    model.compile(
        optimizer="adam",
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"]
    )

    model.fit(
        X_train, y_train,
        epochs=epochs,
        batch_size=batch_size,
        validation_data=(X_test, y_test),
        verbose=0
    )

    # Save model to bytes
    with tempfile.NamedTemporaryFile(suffix='.keras') as tmp:
        model.save(tmp.name)
        tmp.seek(0)
        model_bytes = tmp.read()

    # Save label encoder to bytes
    encoder_bytes = pickle.dumps(label_encoder)

    return model_bytes, encoder_bytes