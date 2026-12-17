from datetime import timedelta

from django.core.management.base import BaseCommand
from django.utils import timezone

from results.models import Attempt
from results.services.exam_evaluation import evaluate_exam_attempt


class Command(BaseCommand):

    help = 'Automatically submit expired examination attempts'

    def handle(self, *args, **kwargs):

        now = timezone.now()

        expired_attempts = Attempt.objects.filter(
            status='IN_PROGRESS'
        ).select_related('exam')

        submitted_count = 0

        for attempt in expired_attempts:

            try:
                deadline = min(
                    attempt.started_at + timedelta(
                        minutes=attempt.exam.duration
                    ),
                    attempt.exam.end_time
                )

                if now >= deadline:

                    result = evaluate_exam_attempt(attempt.id)

                    if result:
                        submitted_count += 1

                        self.stdout.write(
                            self.style.SUCCESS(
                                f'Attempt {attempt.id} automatically submitted.'
                            )
                        )

            except Exception as error:
                self.stderr.write(
                    self.style.ERROR(
                        f'Error processing attempt {attempt.id}: {error}'
                    )
                )

        self.stdout.write(
            self.style.SUCCESS(
                f'Automatic submission completed. '
                f'Total submitted: {submitted_count}'
            )
        )