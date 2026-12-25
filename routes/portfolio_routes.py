from flask import Blueprint, jsonify, abort, Response, stream_with_context
from flask_login import current_user, login_required
from services.portfolio_service import portfolio_snapshot, DEMO_PORTFOLIOS
from services.risk_service import analyze_risk
from models.db_models import AdvisorGrant
from extensions import db
from services.market_stream import market_tick, sse_message, TICK_SECONDS
import time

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


@portfolio_bp.get("/market")
@login_required
def market_snapshot():
    return jsonify(market_tick())


@portfolio_bp.get("/market/stream")
@login_required
def market_stream():
    @stream_with_context
    def ticks():
        for _ in range(15):
            yield sse_message(market_tick())
            time.sleep(TICK_SECONDS)
    return Response(ticks(), mimetype="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})
