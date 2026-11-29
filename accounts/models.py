from django.db import models
from django.contrib.auth.models import AbstractUser

class CustomUser(AbstractUser):

    ROLE_CHOICES=[
        ('ADMIN','Administrator'),
        ('EXAMINER','Examiner'),
        ('STUDENT','Student')
    ]

    role=models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default='STUDENT'
    )

    def __str__(self):
        return self.username