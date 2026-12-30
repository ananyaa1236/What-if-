"""Celery + Redis configuration for asynchronous heavy simulation workloads."""

from app.config import get_settings

settings = get_settings()

celery_app = None
if settings.is_celery_enabled:
    try:
        from celery import Celery

        celery_app = Celery(
            "whatif_workers",
            broker=settings.celery_broker_url,
            backend=settings.celery_result_backend or settings.celery_broker_url,
        )
        celery_app.conf.update(
            task_serializer="json",
            accept_content=["json"],
            result_serializer="json",
            timezone="UTC",
            enable_utc=True,
            task_time_limit=120,
            task_soft_time_limit=90,
            task_acks_late=True,
        )
    except ImportError:
        celery_app = None
