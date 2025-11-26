from rest_framework import routers
from django.urls import path, include
from api.test.views import TestView
from api.prediction.views import PredictView
from api.prediction.views import TrainModelView
from api.user.views import signup

router = routers.DefaultRouter()
#add class views
router.register(r'test', TestView, basename='test')

#add function based views
urlpatterns = router.urls + [
    path('signup/', signup, name='signup'),
    path('prediction/', PredictView.as_view(), name='prediction'),
    path('train/', TrainModelView.as_view(), name='train')
]
