from flask import Blueprint, jsonify, request, current_app
from pathlib import Path
from flask_login import login_required
from services.retrieval import get_index, optimize_query, cached_search, cache_metrics
from services.drift_monitor import monitor
from services.vector_store import get_vector_store

retrieval_bp = Blueprint("retrieval", __name__, url_prefix="/api/retrieval")


@retrieval_bp.get("")
@login_required
def search():
    query = request.args.get("q", "")[:1000]
    index = get_index()
    try:
        mode = request.args.get('mode','hybrid')
        topic = request.args.get('topic') or None
        if mode == 'vector-db':
            hits = get_vector_store(str(Path(current_app.instance_path)/'retrieval.sqlite')).search(query,topic=topic)
        else:
            hits = cached_search(query, mode=mode, topic=topic)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    drift = monitor.observe(query)
    return jsonify({"query": query, "optimized_query": optimize_query(query), "hits": hits,
                    "chunks": len(index.chunks), "documents": len({c['document'] for c in index.chunks}), "cache":cache_metrics(), "drift_status":drift['status']})


@retrieval_bp.get("/clusters")
@login_required
def clusters():
    return jsonify(get_index().clusters())
