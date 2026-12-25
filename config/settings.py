import os
import secrets

class Config:
    DEMO_MODE = os.getenv("AURA_DEMO_MODE", "1") == "1"
    SECRET_KEY = os.getenv("SECRET_KEY") or (secrets.token_hex(32) if DEMO_MODE else None)
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = not DEMO_MODE
    CELERY_ALWAYS_EAGER = os.getenv('AURA_EAGER_MODE','0') == '1'
    ENABLE_LLM = os.getenv('AURA_ENABLE_LLM','1') == '1'
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL", "sqlite:///aura_wealth.db")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    CELERY_BROKER_URL = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
    MODEL_NAME = os.getenv("MODEL_NAME", "Qwen/Qwen2.5-0.5B-Instruct")
    MAX_HISTORY_MESSAGES = int(os.getenv("MAX_HISTORY_MESSAGES", "12"))
    MAX_CONTENT_LENGTH = int(os.getenv("MAX_CONTENT_LENGTH", "419430400"))  # 400 MiB request limit


def validate_settings(config):
    if not config.get('DEMO_MODE') and (not config.get('SECRET_KEY') or len(config['SECRET_KEY']) < 32):
        raise RuntimeError('Set a deployment SECRET_KEY of at least 32 characters when AURA_DEMO_MODE=0.')
