FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/app/.cache/huggingface \
    FLASK_RUN_HOST=0.0.0.0 \
    FLASK_RUN_PORT=5000

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        curl \
        espeak \
        ffmpeg \
        libsndfile1 \
        tesseract-ocr \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN python -m pip install --upgrade pip \
    && python -m pip install -r requirements.txt

COPY app.py app_factory.py celery_worker.py extensions.py ./
COPY config ./config
COPY models ./models
COPY routes ./routes
COPY services ./services
COPY static ./static
COPY templates ./templates
COPY workers ./workers

RUN mkdir -p /app/uploads /app/instance /app/.cache/huggingface

EXPOSE 5000

CMD ["python", "app.py"]
