from django.urls import re_path
from .consumer import PredictConsumer

websocket_urlpatterns = [
    re_path(r'ws/prediction/$', PredictConsumer.as_asgi()),
]