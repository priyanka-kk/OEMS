from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import CustomUser
from .serializers import AdminUserSerializer
from .permissions import IsAdminRole

class UserViewSet(viewsets.ModelViewSet):
    queryset=CustomUser.objects.all().order_by('id')
    serializer_class=AdminUserSerializer
    permission_classes=[IsAuthenticated,IsAdminRole]

class CurrentUserView(APIView):
    permission_classes=[IsAuthenticated]

    def get(self,request):
        return Response({
            'id':request.user.id,
            'username':request.user.username,
            'role':request.user.role
        })
    
