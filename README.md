# Aura Wealth GenAI Async App

A Flask + Celery + Redis event-driven GenAI demo for Aura Wealth.

## Features

- Per-user login and separate conversation history
- Multi-turn dialogue management with user-specific context
- Qwen/Qwen2.5-0.5B-Instruct text chat in the Celery worker
- Async image understanding upload workflow
- Unsupported file type response with workaround guidance
- Multiple audio upload workflow
- >4 speaker meeting workflow with diarization-ready hook
- Voice reply generation with `pyttsx3` and browser speech synthesis fallback
- Live user-AI voice interaction through browser Web Speech API
- Structured table extraction with 40-cell validator
- Chart extraction/recreation with responsive Chart.js UI
- 30+ data point and 3-series chart validator

## Start Redis

```bash
docker compose up -d redis
```

## Start Flask

```bash
python app.py
```

## Start Celery worker

On Windows, use solo pool:

```bash
celery -A celery_worker.app worker --loglevel=info --pool=solo
```

On macOS/Linux:

```bash
celery -A celery_worker.app worker --loglevel=info
```

## Demo users

```text
alice / password
ben / password
```

Each user sees a different saved persona context and separate conversation history.

## GenAI model notes

### Text

The text assistant uses:

```text
Qwen/Qwen2.5-0.5B-Instruct
```

This is a text-only instruction model.

### Vision

Image understanding uses an optional image-to-text model:

```text
Salesforce/blip-image-captioning-base
```

If the model is not available locally, the app returns a graceful fallback message instead of crashing.

### Audio

Audio transcription uses an optional Whisper ASR pipeline:

```text
openai/whisper-small
```

For accurate diarization with more than 4 speakers, integrate `pyannote.audio` and pass a Hugging Face token. The included implementation gives a diarization-ready workflow and a heuristic fallback.

### Structured vision

- CSV/XLSX table extraction is exact.
- Image table extraction uses OCR via `pytesseract`; install the Tesseract binary separately if needed.
- Chart screenshots are approximated in the demo. Upload CSV/XLSX/JSON for accurate chart recreation.

## Unsupported file types

The `/api/genai/unsupported` route demonstrates a controlled failure response with feature-specific workarounds. For example:

- Convert unsupported image files to PNG/JPG/WebP.
- Extract audio from video with ffmpeg.
- Export tables/charts as CSV/XLSX for exact extraction.

## Recommended project structure

```text
aura_wealth_genai_app/
├── app.py
├── app_factory.py
├── celery_worker.py
├── config/
├── models/
├── routes/
│   ├── auth_routes.py
│   ├── chat_routes.py
│   └── genai_routes.py
├── services/
│   ├── qwen_service.py
│   ├── dialogue_manager.py
│   ├── vision_service.py
│   ├── audio_service.py
│   ├── speech_service.py
│   ├── structured_vision_service.py
│   └── file_policy.py
├── workers/
│   └── tasks.py
├── static/
│   ├── css/
│   ├── generated/
│   └── js/
├── templates/
├── uploads/
├── requirements.txt
└── docker-compose.yml
```

## Important local setup notes

If the database already exists from an older version, delete the old SQLite file before running this version:

```bash
rm instance/aura_wealth.db
```

On Windows PowerShell:

```powershell
Remove-Item .\instance\aura_wealth.db
```

Then restart Flask so `db.create_all()` creates the new `job_type` and `result_json` columns.
