import tempfile
import pickle
import tensorflow as tf
import numpy as np

def load_model_and_encoder_from_obj(obj):
    if obj is None:
        raise Exception("Model object not found.")
    with tempfile.NamedTemporaryFile(suffix='.keras') as tmp_model, \
         tempfile.NamedTemporaryFile(suffix='.pkl') as tmp_encoder:
        tmp_model.write(obj.model_file)
        tmp_model.flush()
        model = tf.keras.models.load_model(tmp_model.name)
        tmp_encoder.write(obj.encoder_file)
        tmp_encoder.flush()
        with open(tmp_encoder.name, 'rb') as f:
            encoder = pickle.load(f)
    return model, encoder

def load_latest_model_and_encoder():
    from .models import TrainedModel
    obj = TrainedModel.objects.filter(is_active=True).first()
    if obj is None:
        raise Exception("No active model found.")
    return load_model_and_encoder_from_obj(obj)

def load_active_model_and_encoder():
    from .models import TrainedModel
    obj = TrainedModel.objects.filter(is_active=True).first()
    if obj is None:
        raise Exception("No active model found.")
    return load_model_and_encoder_from_obj(obj)

def load_model_and_encoder_by_id(model_id):
    from .models import TrainedModel
    obj = TrainedModel.objects.filter(id=model_id).first()
    if obj is None:
        raise Exception(f"Model with id {model_id} not found.")
    return load_model_and_encoder_from_obj(obj)

def prep_data_for_model(landmarks):
    points = []
    for lm in landmarks:
        points.append([lm['x'], lm['y'], lm['z']])
    points = np.array(points, dtype=np.float32)

    coords = []
    for point in points:
        coords.append((point[0], point[1], point[2]))

    diffs = []
    for i in range(21):
        xi, yi, zi = coords[i]
        for j in range(21):
            xj, yj, zj = coords[j]
            dx = xj - xi
            dy = yj - yi
            dz = zj - zi
            diffs.append(dx)
            diffs.append(dy)
            diffs.append(dz)

    sample = np.array(diffs, dtype=np.float32).reshape(1, -1)
    return sample