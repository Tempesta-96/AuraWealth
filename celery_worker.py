from app_factory import create_app
from extensions import celery_app
import workers.tasks  # registers Celery tasks

flask_app = create_app()
app = celery_app
