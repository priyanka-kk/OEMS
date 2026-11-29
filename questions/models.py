from django.db import models

class Question(models.Model):

    subject=models.ForeignKey(
        'subjects.Subject',
        on_delete=models.PROTECT,
        related_name='questions'
    )

    question_text=models.TextField()

    difficulty=models.CharField(
        max_length=20,
        choices=[
            ('EASY','Easy'),
            ('MEDIUM','Medium'),
            ('HARD','Hard')
        ],
        default='MEDIUM'
    )

    created_at=models.DateTimeField(auto_now_add=True)

def __str__(self):
    return self.question_text[:50]


class Option(models.Model):

    question=models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name='options'
    )

    option_text=models.CharField(max_length=255)

    is_correct=models.BooleanField(default=False)

def __str__(self):
    return self.option_text