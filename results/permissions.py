from rest_framework.permissions import BasePermission

class IsStudent(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and not request.user.is_superuser
            and request.user.role=='STUDENT'
        )

class IsExaminer(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and not request.user.is_superuser
            and request.user.role == 'EXAMINER'
        )

class IsAdmin(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and request.user.role == 'ADMIN'
    )    