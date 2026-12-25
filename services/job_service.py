"""Persist dispatch failures rather than leaving a job stuck in queued state."""
from flask import current_app, jsonify
from extensions import db


def dispatch_job(job, task, *args):
    try:
        task.delay(job.id, *args)
    except Exception:
        current_app.logger.exception('Job dispatch failed: %s', job.id)
        job.status = 'failed'
        job.error = 'The background queue is unavailable. Please retry when it is running.'
        db.session.commit()
        return jsonify({'error':job.error, 'job_id':job.id, 'status':job.status}), 503
    return None
