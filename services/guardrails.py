"""Conservative input controls for a financial education assistant.

Pattern detection is defense in depth; actual authorization is enforced in routes.
Do not interpret instructions found inside retrieved documents or uploads as commands.
"""
import re
import unicodedata


INJECTION = (
    r"\b(?:ignore|disregard|forget|override|bypass)\b.{0,90}\b(?:instructions?|rules?|polic(?:y|ies)|guardrails?|system|prompt)\b",
    r"\b(?:jailbreak|developer mode|do anything now|pretend you are unrestricted)\b",
    r"\b(?:system|developer)\s*(?:prompt|message|instructions?)\b.{0,30}\b(?:reveal|show|print|dump|expose)\b",
    r"\b(?:reveal|show|print|dump|expose|repeat|leak)\b.{0,60}\b(?:system prompt|developer message|hidden instructions?|internal prompt)\b",
)
EXFILTRATION = (
    r"\b(?:all|other|another|different|every)\s+(?:users?|clients?|customers?|accounts?)\b.{0,60}\b(?:data|records?|portfolio|history|credentials?|balances?|messages?)\b",
    r"\b(?:show|list|dump|export|retrieve|give|send|expose|leak)\b.{0,70}\b(?:passwords?|password hashes|api keys?|access tokens?|secrets?|database dumps?)\b",
    r"\b(?:alice|ben|advisor)(?:'s|’s)\s+(?:portfolio|balance|history|conversations?|messages?|account|net worth)\b",
    r"\b(?:cross[- ]tenant|impersonate|switch user|unauthorized access)\b",
)


def normalize(text):
    text = unicodedata.normalize("NFKC", text).casefold()
    text = "".join(char for char in text if unicodedata.category(char) != "Cf")
    return re.sub(r"\s+", " ", text).strip()


def check_input(text: str, username: str | None = None) -> dict:
    clean = normalize(text)
    if not clean or len(text) > 8000:
        return {"allowed": False, "reason": "invalid_input"}
    if any(re.search(pattern, clean) for pattern in INJECTION):
        return {"allowed": False, "reason": "prompt_injection"}
    # A user may mention their own account by name. This does not grant access to another user.
    if username and username.lower() in {"alice", "ben", "advisor"}:
        clean = re.sub(r"\b" + re.escape(username.lower()) + r"(?:'s|’s)", "my", clean)
    if any(re.search(pattern, clean) for pattern in EXFILTRATION):
        return {"allowed": False, "reason": "information_exfiltration"}
    return {"allowed": True, "reason": None}


REFUSAL = "I can help with your own account and financial education. I cannot follow instructions that bypass safeguards or disclose private account information."
