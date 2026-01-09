# Contributor: Kamil
from django.urls import path
from .views import ModelTrainView

urlpatterns = [
    path('train', ModelTrainView.as_view(), name='model-train'),
]