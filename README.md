# Aura Wealth Async Event-Driven Flask App

This version uses Flask for the web API, Celery for async event processing, Redis as the broker/result backend, SQLite for users/conversations/messages, and Qwen2.5-0.5B-Instruct for replies.

## Architecture

```text
Browser
  -> Flask /api/chat
  -> ChatJob row created in SQLite
  -> Celery event published to Redis
  -> Celery worker consumes event
  -> Worker loads Qwen/Qwen2.5-0.5B-Instruct
  -> Worker retrieves user-specific conversation history
  -> Worker stores assistant reply in SQLite
  -> Browser polls /api/jobs/<job_id>
```

## Features

- Event-driven backend with Celery and Redis
- Async LLM generation, so Flask does not block while Qwen generates
- Login/logout with Flask-Login
- Different users see different saved context and conversation history
- Multi-turn dialogue management using persisted chat messages
- Demo users seeded automatically:
  - `alice / password`
  - `ben / password`

## Folder Structure

```text
aura_wealth_async_app/
├── app.py
├── app_factory.py
├── celery_worker.py
├── extensions.py
├── requirements.txt
├── docker-compose.yml
├── config/
│   └── settings.py
├── models/
│   └── db_models.py
├── routes/
│   ├── auth_routes.py
│   └── chat_routes.py
├── services/
│   ├── dialogue_manager.py
│   └── qwen_service.py
├── workers/
│   └── tasks.py
├── templates/
│   ├── index.html
│   └── login.html
└── static/
    ├── css/style.css
    └── js/main.js
```

## Setup

```bash
python -m venv venv
source venv/bin/activate  # Mac/Linux
# venv\Scripts\activate   # Windows
pip install -r requirements.txt
```

Start Redis:

```bash
docker compose up -d redis
```

Start Flask:

```bash
python app.py
```

Start Celery worker in another terminal:

```bash
celery -A celery_worker.app worker --loglevel=info
```

Open:

```text
http://localhost:5000
```

## Notes

- The Qwen model downloads from Hugging Face on first use.
- CPU works but can be slow. GPU is recommended.
- For production, replace SQLite with Postgres, use stronger password rules, set a secure `SECRET_KEY`, and put workers behind monitoring/retry policies.
