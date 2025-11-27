from django.urls import re_path
from .consumer import ModelPredictConsumer

websocket_urlpatterns = [
    re_path(r'ws/models/(?P<model_id>\d+)/ws$', ModelPredictConsumer.as_asgi()),
    re_path(r'ws/models/$', ModelPredictConsumer.as_asgi()),
]