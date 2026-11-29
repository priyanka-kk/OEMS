from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser

@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):

    fieldsets=UserAdmin.fieldsets+(
       ('OEMS User Role',{
           'fields':('role',)
       }),
    )

    add_fieldsets=UserAdmin.add_fieldsets+(
        (
            'OEMS USer Role',{
                'fields':('role',)
            }),
        )
    list_display=(
        'username',
        'email',
        'role',
        'is_staff',
        'is_superuser'
    )
    
