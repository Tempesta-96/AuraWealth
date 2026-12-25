from flask import Blueprint, jsonify, request
from flask_login import login_required
from services.retrieval import get_index, optimize_query, cached_search, cache_metrics
from services.drift_monitor import monitor

retrieval_bp = Blueprint("retrieval", __name__, url_prefix="/api/retrieval")


@retrieval_bp.get("")
@login_required
def search():
    query = request.args.get("q", "")[:1000]
    index = get_index()
    try:
        hits = cached_search(query, mode=request.args.get("mode", "hybrid"), topic=request.args.get("topic") or None)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    drift = monitor.observe(query)
    return jsonify({"query": query, "optimized_query": optimize_query(query), "hits": hits,
                    "chunks": len(index.chunks), "documents": len({c['document'] for c in index.chunks}), "cache":cache_metrics(), "drift_status":drift['status']})


@retrieval_bp.get("/clusters")
@login_required
def clusters():
    return jsonify(get_index().clusters())
