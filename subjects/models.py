from django.db import models
from django.conf import settings

class Subject(models.Model):

    subject_name=models.CharField(max_length=100)

    description=models.TextField(blank=True)

    created_by=models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    created_at=models.DateTimeField(auto_now_add=True)

def __str__(self):
    return self.subject_name

