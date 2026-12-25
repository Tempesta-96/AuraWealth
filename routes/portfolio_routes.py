from flask import Blueprint, jsonify
from flask_login import current_user, login_required
from services.portfolio_service import portfolio_snapshot

portfolio_bp = Blueprint("portfolio", __name__, url_prefix="/api/portfolio")


@portfolio_bp.get("")
@login_required
def snapshot():
    # Identity comes from the server-side authenticated session, never a query parameter.
    return jsonify(portfolio_snapshot(current_user.username))
