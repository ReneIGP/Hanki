from rest_framework import routers
from django.urls import path, include
from api.test.views import TestView  

router = routers.DefaultRouter()
router.register(r'test', TestView, basename='test')
