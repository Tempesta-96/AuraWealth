from models.db_models import User, Conversation, Message
from extensions import db

SYSTEM_PROMPT = """
You are Aura Wealth Assistant, a professional AI assistant for Aura Wealth.
You explain wealth planning, investing concepts, risk, budgeting, diversification, and retirement concepts in simple terms.
You provide general educational information only. You do not provide personalised financial advice, guarantee returns, or recommend specific financial products.
For personalised recommendations, remind the user to consult a licensed financial adviser.
""".strip()

def get_or_create_conversation(user_id: int, conversation_id: int | None = None) -> Conversation:
    if conversation_id:
        convo = Conversation.query.filter_by(id=conversation_id, user_id=user_id).first()
        if convo:
            return convo
    convo = Conversation(user_id=user_id, title="Aura Wealth Chat")
    db.session.add(convo)
    db.session.commit()
    return convo

def add_message(conversation_id: int, user_id: int, role: str, content: str) -> Message:
    msg = Message(conversation_id=conversation_id, user_id=user_id, role=role, content=content)
    db.session.add(msg)
    db.session.commit()
    return msg

def get_llm_messages(user_id: int, conversation_id: int, max_history: int = 12, through_message_id=None) -> list[dict]:
    user = User.query.get(user_id)
    persona = user.persona_context if user else ""
    system = SYSTEM_PROMPT
    if persona:
        system += f"\n\nKnown user context for this logged-in user:\n{persona}"

    query = Message.query.filter_by(conversation_id=conversation_id, user_id=user_id)
    if through_message_id is not None:
        query = query.filter(Message.id <= through_message_id)
    rows = (
        query
        .order_by(Message.created_at.desc())
        .limit(max_history)
        .all()
    )
    rows = list(reversed(rows))
    return [{"role": "system", "content": system}] + [
        {"role": m.role, "content": m.content} for m in rows if m.role in {"user", "assistant"}
    ]
