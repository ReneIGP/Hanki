from rest_framework import routers
from django.urls import path, include
from api.test.views import TestView
from api.models.views import (
    predictGesture,
    getAllModels,
    trainNewModel,
    retrainModelById,
    selectModelById,
    deleteModelById,
    getActiveModel,
    getCurrentActiveLabels
)
from api.user.views import signup, getStats

router = routers.DefaultRouter()
#add class views
router.register(r'test', TestView, basename='test')

#add function based views
urlpatterns = router.urls + [
    path('signup/', signup, name='signup'),
    path('users/stats/', getStats, name='user-stats'),
    path('models/predict/', predictGesture, name='prediction'),
    path('models/train/', trainNewModel, name='train'),
    path('models/', getAllModels, name='get-all-models'),
    path('models/<int:model_id>/retrain/', retrainModelById, name='retrain'),
    path('models/<int:model_id>/select/', selectModelById, name='select-model'),
    path('models/<int:model_id>/', deleteModelById, name='delete-model'),
    path('models/status/', getActiveModel, name='active-model'),
    path('models/labels/', getCurrentActiveLabels, name="active-labels"),
]
