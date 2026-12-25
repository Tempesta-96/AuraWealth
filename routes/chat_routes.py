import uuid
from flask import Blueprint, render_template, request, jsonify, current_app
from flask_login import login_required, current_user
from extensions import db
from models.db_models import Conversation, Message, ChatJob
from services.dialogue_manager import get_or_create_conversation, add_message
from workers.tasks import generate_reply
from routes.portfolio_routes import is_advisor

chat_bp = Blueprint("chat", __name__)

@chat_bp.route("/")
@login_required
def home():
    conversations = Conversation.query.filter_by(user_id=current_user.id).order_by(Conversation.updated_at.desc()).all()
    active = conversations[0] if conversations else get_or_create_conversation(current_user.id)
    return render_template("index.html", conversations=conversations, active_conversation=active, model_name=current_app.config["MODEL_NAME"], advisor=is_advisor(current_user.id))

@chat_bp.route("/api/model", methods=["GET"])
@login_required
def model_info():
    return jsonify({
        "company": "Aura Wealth",
        "model_name": current_app.config["MODEL_NAME"],
        "role": "Multi-turn financial education assistant",
        "runtime": "Loaded lazily inside the Celery worker on first generation request",
        "async_backend": "Celery + Redis",
    })

@chat_bp.route("/api/conversations", methods=["POST"])
@login_required
def create_conversation():
    convo = Conversation(user_id=current_user.id, title="New Aura Wealth Chat")
    db.session.add(convo)
    db.session.commit()
    return jsonify({"conversation_id": convo.id, "title": convo.title})

@chat_bp.route("/api/conversations/<int:conversation_id>/messages", methods=["GET"])
@login_required
def get_messages(conversation_id):
    convo = Conversation.query.filter_by(id=conversation_id, user_id=current_user.id).first_or_404()
    messages = Message.query.filter_by(conversation_id=convo.id, user_id=current_user.id).order_by(Message.created_at.asc()).all()
    return jsonify({
        "conversation_id": convo.id,
        "title": convo.title,
        "messages": [{"role": m.role, "content": m.content, "created_at": m.created_at.isoformat()} for m in messages]
    })

@chat_bp.route("/api/chat", methods=["POST"])
@login_required
def chat():
    data = request.get_json(silent=True) or {}
    message = data.get("message", "").strip()
    conversation_id = data.get("conversation_id")
    if not message:
        return jsonify({"error": "Message cannot be empty."}), 400

    convo = get_or_create_conversation(current_user.id, conversation_id)
    add_message(convo.id, current_user.id, "user", message)
    if convo.title in {"New conversation", "Aura Wealth Chat", "New Aura Wealth Chat"}:
        convo.title = message[:60]

    job_id = uuid.uuid4().hex
    job = ChatJob(id=job_id, user_id=current_user.id, conversation_id=convo.id, status="queued")
    db.session.add(job)
    db.session.commit()

    generate_reply.delay(job_id, current_user.id, convo.id)
    return jsonify({"job_id": job_id, "conversation_id": convo.id, "status": "queued"}), 202

@chat_bp.route("/api/jobs/<job_id>", methods=["GET"])
@login_required
def job_status(job_id):
    job = ChatJob.query.filter_by(id=job_id, user_id=current_user.id).first_or_404()
    payload = {"job_id": job.id, "status": job.status, "conversation_id": job.conversation_id}
    if job.status == "completed":
        latest = Message.query.filter_by(
            conversation_id=job.conversation_id,
            user_id=current_user.id,
            role="assistant"
        ).order_by(Message.created_at.desc()).first()
        payload["response"] = latest.content if latest else ""
    if job.status == "failed":
        payload["error"] = job.error or "Generation failed."
    return jsonify(payload)
