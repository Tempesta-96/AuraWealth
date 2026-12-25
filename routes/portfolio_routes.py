from flask import Blueprint, jsonify, abort
from flask_login import current_user, login_required
from services.portfolio_service import portfolio_snapshot, DEMO_PORTFOLIOS
from services.risk_service import analyze_risk
from models.db_models import AdvisorGrant
from extensions import db

portfolio_bp = Blueprint("portfolio", __name__, url_prefix="/api/portfolio")


@portfolio_bp.get("")
@login_required
def snapshot():
    # Identity comes from the server-side authenticated session, never a query parameter.
    return jsonify(portfolio_snapshot(current_user.username))


def is_advisor(user_id):
    return db.session.get(AdvisorGrant, user_id) is not None


@portfolio_bp.get("/risk")
@login_required
def risk():
    return jsonify(analyze_risk(portfolio_snapshot(current_user.username)))


@portfolio_bp.get("/advisor/clients")
@login_required
def advisor_clients():
    if not is_advisor(current_user.id):
        abort(403)
    clients = []
    for username in DEMO_PORTFOLIOS:
        account = portfolio_snapshot(username)
        clients.append({"username": username, "net_worth": account["net_worth"],
                        "goals": account["goals"], "risk": analyze_risk(account)})
    clients.sort(key=lambda client: client["risk"]["score"] or 0, reverse=True)
    return jsonify({"simulated": True, "clients": clients})
