from rest_framework import routers
from django.urls import path, include
from api.test.views import TestView
from api.predict.predict import PredictView
from api.user.views import signup

router = routers.DefaultRouter()
#add class views
router.register(r'test', TestView, basename='test')

#add function based views
urlpatterns = router.urls + [
    path('signup/', signup, name='signup'),
    path('predict/', PredictView.as_view(), name='predict'),
]
