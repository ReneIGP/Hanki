from rest_framework import viewsets
from rest_framework.response import Response

class TestView(viewsets.ViewSet):
    def list(self, request):
        return Response({"message": "test ok"})