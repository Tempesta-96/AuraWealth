from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from celery import Celery

db = SQLAlchemy()
login_manager = LoginManager()
login_manager.login_view = "auth.login"

celery_app = Celery("aura_wealth")
