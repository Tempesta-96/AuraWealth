from extensions import celery_app, db
from flask import current_app
from models.db_models import ChatJob, User, Message
from services.dialogue_manager import get_llm_messages
from services.agent_workflow import run_workflow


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


def _completed_result(job_id):
    job = db.session.get(ChatJob, job_id)
    if not job: raise ValueError('Job does not exist')
    return job.result_json if job.status == 'completed' else None


def _fail_job(job_id, exc):
    db.session.rollback()
    # Do not expose raw system errors, credentials or filesystem paths to users.
    message = str(exc) if isinstance(exc, ValueError) else 'Processing failed. Please check the model and worker configuration.'
    _set_job(job_id, 'failed', error=message)

@celery_app.task(name="chat.generate_reply")
def generate_reply(job_id: str, user_id: int, conversation_id: int, message_id=None):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        messages = get_llm_messages(user_id, conversation_id, through_message_id=message_id)
        user = db.session.get(User, user_id)
        if not user: raise ValueError("Invalid user")
        query = next(row['content'] for row in reversed(messages) if row['role'] == 'user')
        def model_adapter(prompt):
            from services.qwen_service import generate_response
            return generate_response(prompt)
        result = run_workflow(user.username, query, history=messages, generate=model_adapter if current_app.config['ENABLE_LLM'] else None)
        response = result['response']
        result["conversation_id"] = conversation_id
        # Persist the assistant message and completion atomically, preventing duplicate
        # replies if Redis redelivers a task after a process crash.
        updated = ChatJob.query.filter_by(id=job_id,status='running',user_id=user_id,conversation_id=conversation_id).update({'status':'completed','result_json':result})
        if updated == 1:
            db.session.add(Message(conversation_id=conversation_id,user_id=user_id,role='assistant',content=response))
            db.session.commit()
        else:
            db.session.rollback()
            return _completed_result(job_id)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise

@celery_app.task(name="genai.analyze_image")
def analyze_image_task(job_id: str, image_paths, user_prompt: str = ""):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        from services.vision_service import understand_images
        def model_adapter(prompt):
            from services.qwen_service import generate_response
            return generate_response(prompt)
        result = understand_images([image_paths] if isinstance(image_paths,str) else image_paths, user_prompt, generate=model_adapter if current_app.config['ENABLE_LLM'] else None)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise

@celery_app.task(name="genai.analyze_audio")
def analyze_audio_task(job_id: str, audio_paths: list[str], many_speakers: bool = False, question: str = ''):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        from services.audio_service import transcribe_multiple, analyze_many_speakers, answer_audio
        result = transcribe_multiple(audio_paths)
        def model_adapter(prompt):
            from services.qwen_service import generate_response
            return generate_response(prompt)
        result['question_answer'] = answer_audio(result, question, model_adapter if current_app.config['ENABLE_LLM'] else None)
        if many_speakers:
            result["many_speaker_analysis"] = analyze_many_speakers(result, min_speakers=5)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise

@celery_app.task(name="genai.voice_reply")
def voice_reply_task(job_id: str, text: str, output_dir: str):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        from services.speech_service import generate_voice_reply
        result = generate_voice_reply(text, output_dir)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise

@celery_app.task(name="genai.extract_table")
def extract_table_task(job_id: str, file_path: str):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        from services.structured_vision_service import extract_table
        result = extract_table(file_path)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise

@celery_app.task(name="genai.extract_chart")
def extract_chart_task(job_id: str, file_path: str):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        from services.structured_vision_service import extract_chart
        result = extract_chart(file_path)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise


@celery_app.task(name="genai.synthetic_table")
def synthetic_table_task(job_id: str, file_path: str):
    completed = _completed_result(job_id)
    if completed is not None: return completed
    _set_job(job_id, "running")
    try:
        from services.structured_vision_service import generate_synthetic
        result = generate_synthetic(file_path)
        _set_job(job_id, "completed", result=result)
        return result
    except Exception as exc:
        _fail_job(job_id, exc)
        raise
