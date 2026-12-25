import uuid
from pathlib import Path
from flask import Blueprint, request, jsonify, current_app, send_from_directory, abort
from flask_login import login_required, current_user
from extensions import db
from models.db_models import ChatJob
from services.file_policy import (
    IMAGE_EXTENSIONS, AUDIO_EXTENSIONS, TABLE_EXTENSIONS, CHART_EXTENSIONS,
    validate_file, save_upload, WORKAROUNDS
)
from workers.tasks import analyze_image_task, analyze_audio_task, voice_reply_task, extract_table_task, extract_chart_task, synthetic_table_task
from services.job_service import dispatch_job

genai_bp = Blueprint("genai", __name__, url_prefix="/api/genai")


def _upload_dir() -> str:
    return str(current_app.config.get('UPLOAD_DIR') or Path(current_app.root_path) / "uploads")

def _static_generated_dir() -> str:
    return str(Path(current_app.instance_path) / "generated")

def _create_job(job_type: str, conversation_id: int | None = None) -> ChatJob:
    job = ChatJob(id=uuid.uuid4().hex, user_id=current_user.id, conversation_id=conversation_id, job_type=job_type, status="queued")
    db.session.add(job)
    db.session.commit()
    return job

@genai_bp.route("/unsupported", methods=["POST"])
@login_required
def unsupported_demo():
    feature = request.form.get("feature", "image")
    uploaded = request.files.get("file")
    filename = uploaded.filename if uploaded else "no file"
    return jsonify({
        "status": "unsupported",
        "filename": filename,
        "message": "This file type is not supported by the selected GenAI feature.",
        "workaround": WORKAROUNDS.get(feature, "Convert the file into a supported format and upload again."),
        "supported_examples": {
            "image": sorted(IMAGE_EXTENSIONS),
            "audio": sorted(AUDIO_EXTENSIONS),
            "table": sorted(TABLE_EXTENSIONS),
            "chart": sorted(CHART_EXTENSIONS),
        }
    }), 415

@genai_bp.route("/image", methods=["POST"])
@login_required
def image_understanding():
    files = request.files.getlist("image")
    if not 1 <= len(files) <= 4:
        return jsonify({'error':'Upload between one and four images.'}),400
    for file in files:
        ok, message, workaround = validate_file(file, IMAGE_EXTENSIONS, "image")
        if not ok: return jsonify({"error": message, "workaround": workaround, "supported": sorted(IMAGE_EXTENSIONS)}), 415
    prompt = request.form.get("prompt", "")[:8000]
    paths = [save_upload(file, _upload_dir(), f"u{current_user.id}_image_{uuid.uuid4().hex}") for file in files]
    job = _create_job("image_understanding")
    failed = dispatch_job(job, analyze_image_task, paths, prompt)
    if failed: return failed
    return jsonify({"job_id": job.id, "status": job.status, "accepted_files":len(paths)}), 202

@genai_bp.route("/audio", methods=["POST"])
@login_required
def audio_understanding():
    files = request.files.getlist("audio")
    many_speakers = request.form.get("many_speakers", "false").lower() == "true"
    if not files:
        return jsonify({"error": "Upload at least one audio file.", "workaround": WORKAROUNDS["audio"]}), 400
    paths = []
    unsupported = []
    for file in files:
        ok, message, workaround = validate_file(file, AUDIO_EXTENSIONS, "audio")
        if not ok:
            unsupported.append({"filename": file.filename, "error": message, "workaround": workaround})
            continue
        paths.append(save_upload(file, _upload_dir(), f"u{current_user.id}_audio_{uuid.uuid4().hex}"))
    if not paths:
        return jsonify({"error": "No supported audio files were uploaded.", "unsupported": unsupported}), 415
    job = _create_job("audio_understanding")
    failed = dispatch_job(job, analyze_audio_task, paths, many_speakers, request.form.get('prompt','')[:8000])
    if failed: return failed
    return jsonify({"job_id": job.id, "status": job.status, "accepted_files": len(paths), "unsupported": unsupported}), 202

@genai_bp.route("/voice-reply", methods=["POST"])
@login_required
def voice_reply():
    data = request.get_json(silent=True) or {}
    text = (data.get("text") or "Aura Wealth has generated this voice reply.").strip()
    job = _create_job("voice_reply")
    failed = dispatch_job(job, voice_reply_task, text[:1200], _static_generated_dir())
    if failed: return failed
    return jsonify({"job_id": job.id, "status": job.status}), 202

@genai_bp.route("/table", methods=["POST"])
@login_required
def table_extraction():
    file = request.files.get("table")
    ok, message, workaround = validate_file(file, TABLE_EXTENSIONS, "table")
    if not ok:
        return jsonify({"error": message, "workaround": workaround, "supported": sorted(TABLE_EXTENSIONS)}), 415
    path = save_upload(file, _upload_dir(), f"u{current_user.id}_table_{uuid.uuid4().hex}")
    job = _create_job("structured_table_extraction")
    failed = dispatch_job(job, extract_table_task, path)
    if failed: return failed
    return jsonify({"job_id": job.id, "status": job.status}), 202

@genai_bp.route("/chart", methods=["POST"])
@login_required
def chart_extraction():
    file = request.files.get("chart")
    ok, message, workaround = validate_file(file, CHART_EXTENSIONS, "chart")
    if not ok:
        return jsonify({"error": message, "workaround": workaround, "supported": sorted(CHART_EXTENSIONS)}), 415
    path = save_upload(file, _upload_dir(), f"u{current_user.id}_chart_{uuid.uuid4().hex}")
    job = _create_job("chart_extraction")
    failed = dispatch_job(job, extract_chart_task, path)
    if failed: return failed
    return jsonify({"job_id": job.id, "status": job.status}), 202

@genai_bp.route("/jobs/<job_id>", methods=["GET"])
@login_required
def genai_job_status(job_id):
    job = ChatJob.query.filter_by(id=job_id, user_id=current_user.id).first_or_404()
    result = dict(job.result_json or {})
    if job.job_type == 'voice_reply' and result.pop('audio_filename', None):
        result['audio_url'] = f'/api/genai/voice/{job.id}'
    payload = {"job_id": job.id, "status": job.status, "job_type": job.job_type, "result": result}
    if job.status == "failed":
        payload["error"] = job.error or "Task failed."
    return jsonify(payload)


@genai_bp.get('/voice/<job_id>')
@login_required
def private_voice(job_id):
    job = ChatJob.query.filter_by(id=job_id, user_id=current_user.id, job_type='voice_reply', status='completed').first_or_404()
    filename = (job.result_json or {}).get('audio_filename')
    if not filename: abort(404)
    return send_from_directory(_static_generated_dir(), filename, mimetype='audio/wav')


@genai_bp.post("/synthetic-table")
@login_required
def synthetic_table():
    if request.form.get('simulated') != 'on':
        return jsonify({"error": "Confirm that the source contains approved simulated data."}), 400
    file = request.files.get("table")
    ok, message, workaround = validate_file(file, {".csv", ".xlsx"}, "table")
    if not ok: return jsonify({"error": message, "workaround": workaround}), 415
    path = save_upload(file, _upload_dir(), f"u{current_user.id}_synthetic_{uuid.uuid4().hex}")
    job = _create_job("synthetic_table")
    failed = dispatch_job(job, synthetic_table_task, path)
    if failed: return failed
    return jsonify({"job_id": job.id, "status": job.status}), 202
