from app_factory import create_app
from extensions import celery_app
flask_app = create_app()
# Routes register tasks after the Flask-aware task class is configured.
app = celery_app
