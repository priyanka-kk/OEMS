from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import UserViewSet
from .views import UserViewSet,CurrentUserView

router=DefaultRouter()

router.register('users',UserViewSet,basename='users')

urlpatterns=router.urls+[
    path('profile/',CurrentUserView.as_view(),name='current-user')
]