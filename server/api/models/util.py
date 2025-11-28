import tempfile
import pickle
import tensorflow as tf

def load_latest_model_and_encoder():
    from .models import TrainedModel
    obj = TrainedModel.objects.latest('created_at')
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

# TODO: add this
def load_model_and_encoder_by_id():
    print("hello i am mister frog")