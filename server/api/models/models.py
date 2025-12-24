from django.db import models
from django.contrib.auth import get_user_model
# Get the currently active user model
User = get_user_model()

class TrainedModel(models.Model):
    name = models.CharField(max_length=255)
    model_file = models.BinaryField()
    encoder_file = models.BinaryField()
    csv_file = models.FileField(upload_to='training_data/', null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=False)
    precision = models.FloatField(null=True, blank=True)
    recall = models.FloatField(null=True, blank=True)
    f1_score = models.FloatField(null=True, blank=True)
    accuracy = models.FloatField(null=True, blank=True)
    confusion_matrix = models.JSONField(null=True, blank=True)
    classification_report = models.JSONField(null=True, blank=True)
    previous_model = models.ForeignKey(
        'self',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name='next_versions'
    )

class UserPrediction(models.Model):
    model = models.ForeignKey(TrainedModel, on_delete=models.CASCADE)
    predicted_letter = models.CharField(max_length=255)
    target_letter = models.CharField(max_length=255)
    confidence_score = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='predictions'
    )

# class Label(models.Model):
#     name = models.CharField(max_length=256, unique=True)

# class UserLabel(models.Model):
#     user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="user_labels")
#     label = models.ForeignKey(Label, on_delete=models.CASCADE, related_name='user_labels')
#     correct = models.PositiveIntegerField(default=0)
#     total = models.PositiveBigIntegerField(default=0)