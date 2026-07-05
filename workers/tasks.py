from extensions import celery_app, db
from models.db_models import ChatJob
from services.dialogue_manager import get_llm_messages, add_message
from services.qwen_service import generate_response
from services.vision_service import understand_image
from services.audio_service import transcribe_multiple, analyze_many_speakers
from services.structured_vision_service import extract_table, extract_chart
from services.speech_service import generate_voice_reply


def _set_job(job_id: str, status: str, result: dict | None = None, error: str | None = None):
    job = ChatJob.query.get(job_id)
    if job:
        job.status = status
        if result is not None:
            job.result_json = result
        if error is not None:
            job.error = error
        db.session.commit()
    return job

@celery_app.task(name="chat.generate_reply")
def generate_reply(job_id: str, user_id: int, conversation_id: int):
    _set_job(job_id, "running")
    try:
        messages = get_llm_messages(user_id, conversation_id)
        response = generate_response(messages)
        add_message(conversation_id, user_id, "assistant", response)
        result = {"response": response, "conversation_id": conversation_id}
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _set_job(job_id, "failed", error=str(exc))
        raise

@celery_app.task(name="genai.analyze_image")
def analyze_image_task(job_id: str, image_path: str, user_prompt: str = ""):
    _set_job(job_id, "running")
    try:
        result = understand_image(image_path, user_prompt)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _set_job(job_id, "failed", error=str(exc))
        raise

@celery_app.task(name="genai.analyze_audio")
def analyze_audio_task(job_id: str, audio_paths: list[str], many_speakers: bool = False):
    _set_job(job_id, "running")
    try:
        result = transcribe_multiple(audio_paths)
        if many_speakers:
            result["many_speaker_analysis"] = analyze_many_speakers(result, min_speakers=5)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _set_job(job_id, "failed", error=str(exc))
        raise

@celery_app.task(name="genai.voice_reply")
def voice_reply_task(job_id: str, text: str, output_dir: str):
    _set_job(job_id, "running")
    try:
        result = generate_voice_reply(text, output_dir)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _set_job(job_id, "failed", error=str(exc))
        raise

@celery_app.task(name="genai.extract_table")
def extract_table_task(job_id: str, file_path: str):
    _set_job(job_id, "running")
    try:
        result = extract_table(file_path)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _set_job(job_id, "failed", error=str(exc))
        raise

@celery_app.task(name="genai.extract_chart")
def extract_chart_task(job_id: str, file_path: str):
    _set_job(job_id, "running")
    try:
        result = extract_chart(file_path)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _set_job(job_id, "failed", error=str(exc))
        raise
