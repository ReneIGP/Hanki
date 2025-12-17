from rest_framework import routers
from django.urls import path, include
from api.test.views import TestView
from api.models.views import (
    ModelListView, ModelTrainView, ModelSelectView, ModelDeleteView,
    ModelPredictView, ModelRetrainView, ActiveModelCheckView
)
from api.user.views import signup, getStats

router = routers.DefaultRouter()
#add class views
router.register(r'test', TestView, basename='test')

#add function based views
urlpatterns = router.urls + [
    path('signup/', signup, name='signup'),
    path('user/stats/', getStats, name='user-stats'),
    path('models/predict/', ModelPredictView.as_view(), name='prediction'),
    path('models/train/', ModelTrainView.as_view(), name='train'),
    path('models/status/', ActiveModelCheckView.as_view()),
    path('models/', ModelListView.as_view()),
    path('models/<int:model_id>/train/', ModelTrainView.as_view()),
    path('models/<int:model_id>/retrain/', ModelRetrainView.as_view(), name='retrain'),
    path('models/<int:model_id>/select/', ModelSelectView.as_view()),
    path('models/<int:model_id>/', ModelDeleteView.as_view()),
    path('models/<int:model_id>/predict/', ModelPredictView.as_view()),
]
