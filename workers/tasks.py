from extensions import celery_app, db
from models.db_models import ChatJob
from services.dialogue_manager import get_llm_messages, add_message
from services.qwen_service import generate_response

@celery_app.task(name="chat.generate_reply")
def generate_reply(job_id: str, user_id: int, conversation_id: int):
    job = ChatJob.query.get(job_id)
    if job:
        job.status = "running"
        db.session.commit()
    try:
        messages = get_llm_messages(user_id, conversation_id)
        print(f"Messages for conversation {conversation_id}: {messages}")
        response = generate_response(messages)
        print(f"Generated response for conversation {conversation_id}: {response}")
        add_message(conversation_id, user_id, "assistant", response)
        if job:
            job.status = "completed"
            db.session.commit()
        return {"response": response, "conversation_id": conversation_id}
    except Exception as exc:
        if job:
            job.status = "failed"
            job.error = str(exc)
            db.session.commit()
        raise
