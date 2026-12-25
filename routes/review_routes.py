from datetime import datetime, timezone
from flask import Blueprint, jsonify, request, abort
from flask_login import login_required, current_user
from extensions import db
from models.db_models import PortfolioReview, User
from routes.portfolio_routes import is_advisor
from services.portfolio_service import portfolio_snapshot
from services.review_service import propose_review, decide_review

review_bp = Blueprint('reviews', __name__, url_prefix='/api/reviews')


def serialize(item):
    owner = db.session.get(User, item.user_id)
    return {'id': item.id, 'client': owner.username if owner else 'Unknown', 'status': item.status,
            'proposal': item.proposal, 'decision': item.decision, 'created_at': item.created_at.isoformat()}


@review_bp.get('')
@login_required
def list_reviews():
    query = PortfolioReview.query
    if not is_advisor(current_user.id): query = query.filter_by(user_id=current_user.id)
    return jsonify([serialize(item) for item in query.order_by(PortfolioReview.created_at.desc()).limit(100).all()])


@review_bp.post('')
@login_required
def submit_review():
    try: proposal = propose_review(current_user.username, portfolio_snapshot(current_user.username))
    except ValueError as exc: return jsonify({'error':str(exc)}), 400
    existing = PortfolioReview.query.filter_by(user_id=current_user.id, status='pending').first()
    if existing: return jsonify(serialize(existing)), 200
    review = PortfolioReview(user_id=current_user.id, proposal=proposal, status='pending')
    db.session.add(review); db.session.commit()
    return jsonify(serialize(review)), 201


@review_bp.post('/<int:review_id>/decision')
@login_required
def review_decision(review_id):
    if not is_advisor(current_user.id): abort(403)
    item = db.session.get(PortfolioReview, review_id)
    if not item: abort(404)
    if item.user_id == current_user.id: abort(403)
    data = request.get_json(silent=True) or {}
    try: decision = decide_review(item.status, data.get('decision'), data.get('reason'))
    except ValueError as exc: return jsonify({'error':str(exc)}), 400
    updated = PortfolioReview.query.filter_by(id=review_id, status='pending').update({'status':decision['status'], 'decision':decision, 'reviewer_id':current_user.id, 'decided_at':datetime.now(timezone.utc)})
    if updated != 1:
        db.session.rollback(); return jsonify({'error':'Another reviewer has already decided.'}), 409
    db.session.commit()
    return jsonify(serialize(db.session.get(PortfolioReview, review_id)))
