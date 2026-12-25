import uuid
from flask import Blueprint, render_template, request, jsonify, current_app, redirect, url_for
from flask_login import login_required, current_user
from extensions import db
from models.db_models import Conversation, Message, ChatJob
from services.dialogue_manager import get_or_create_conversation, add_message
from workers.tasks import generate_reply
from routes.portfolio_routes import is_advisor
from services.guardrails import check_input, REFUSAL
from services.job_service import dispatch_job

chat_bp = Blueprint("chat", __name__)

@chat_bp.route("/")
def home():
    if not current_user.is_authenticated:
        return redirect(url_for('chat.explore'))
    conversations = Conversation.query.filter_by(user_id=current_user.id).order_by(Conversation.updated_at.desc()).all()
    active = conversations[0] if conversations else get_or_create_conversation(current_user.id)
    return render_template("index.html", conversations=conversations, active_conversation=active, model_name=current_app.config["MODEL_NAME"], advisor=is_advisor(current_user.id))


@chat_bp.get('/explore')
def explore():
    """Public, browser-only sandbox; never creates a real user or grants a role."""
    return redirect(url_for('static', filename='showcase/index.html'))

@chat_bp.route("/api/model", methods=["GET"])
@login_required
def model_info():
    eager = current_app.config['CELERY_ALWAYS_EAGER']
    model = current_app.config['ENABLE_LLM']
    return jsonify({
        "company": "Aura Wealth",
        "model_name": current_app.config["MODEL_NAME"],
        "role": "Multi-turn financial education assistant",
        "runtime": "Optional model enabled; loaded on demand" if model else "Model disabled; deterministic grounded workflow",
        "async_backend": "In-process eager demo" if eager else "Celery + Redis",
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
    value = data.get("message", "")
    if not isinstance(value, str):
        return jsonify({"error": "Message must be text."}), 400
    message = value.strip()
    conversation_id = data.get("conversation_id")
    if not message:
        return jsonify({"error": "Message cannot be empty."}), 400

    verdict = check_input(message, current_user.username)
    if not verdict["allowed"]:
        return jsonify({"error": REFUSAL, "reason": verdict["reason"]}), 400
    if conversation_id is not None:
        if type(conversation_id) is not int or not Conversation.query.filter_by(id=conversation_id, user_id=current_user.id).first():
            return jsonify({"error": "Conversation not found."}), 404

    convo = get_or_create_conversation(current_user.id, conversation_id)
    submitted = add_message(convo.id, current_user.id, "user", message)
    if convo.title in {"New conversation", "Aura Wealth Chat", "New Aura Wealth Chat"}:
        convo.title = message[:60]

    job_id = uuid.uuid4().hex
    job = ChatJob(id=job_id, user_id=current_user.id, conversation_id=convo.id, status="queued")
    db.session.add(job)
    db.session.commit()

    failed = dispatch_job(job, generate_reply, current_user.id, convo.id, submitted.id)
    if failed: return failed
    return jsonify({"job_id": job_id, "conversation_id": convo.id, "status": "queued"}), 202

@chat_bp.route("/api/jobs/<job_id>", methods=["GET"])
@login_required
def job_status(job_id):
    job = ChatJob.query.filter_by(id=job_id, user_id=current_user.id).first_or_404()
    payload = {"job_id": job.id, "status": job.status, "conversation_id": job.conversation_id}
    if job.status == "completed":
        # Each job returns its own persisted result, even when another job finishes later.
        payload["response"] = (job.result_json or {}).get("response", "")
        payload["trace"] = (job.result_json or {}).get("trace", [])
        payload["confidence"] = (job.result_json or {}).get("confidence")
        payload["citations"] = (job.result_json or {}).get("citations", [])
        payload["fallback"] = (job.result_json or {}).get("fallback", False)
    if job.status == "failed":
        payload["error"] = job.error or "Generation failed."
    return jsonify(payload)
