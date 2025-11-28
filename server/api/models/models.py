from django.db import models

class TrainedModel(models.Model):
    name = models.CharField(max_length=255)
    model_file = models.BinaryField()
    encoder_file = models.BinaryField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=False)


