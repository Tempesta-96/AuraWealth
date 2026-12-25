from flask import Flask, session, request, jsonify, abort
from config.settings import Config, validate_settings
from extensions import db, login_manager, celery_app
from models.db_models import User, AdvisorGrant
from services.session_security import new_csrf_token, csrf_valid


def create_app(config_override=None) -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)
    if config_override: app.config.update(config_override)
    validate_settings(app.config)

    @app.context_processor
    def security_context():
        if 'csrf_token' not in session: session['csrf_token'] = new_csrf_token()
        return {'csrf_token': session['csrf_token'], 'demo_mode': app.config['DEMO_MODE']}

    @app.before_request
    def require_csrf():
        if request.method in {'POST', 'PUT', 'PATCH', 'DELETE'} and not csrf_valid(session.get('csrf_token'), request.headers.get('X-CSRF-Token') or request.form.get('csrf_token')):
            if request.path.startswith('/api/'):
                return jsonify({'error':'Invalid or expired session token. Refresh the page.'}), 403
            abort(403)

    db.init_app(app)
    login_manager.init_app(app)

    celery_app.conf.update(
        broker_url='memory://' if app.config['CELERY_ALWAYS_EAGER'] else app.config["CELERY_BROKER_URL"],
        result_backend='cache+memory://' if app.config['CELERY_ALWAYS_EAGER'] else app.config["CELERY_RESULT_BACKEND"],
        task_serializer="json",
        result_serializer="json",
        accept_content=["json"],
        timezone="Asia/Singapore",
        enable_utc=True,
        task_acks_late=True,
        task_reject_on_worker_lost=True,
        worker_prefetch_multiplier=1,
        broker_transport_options={'visibility_timeout': 3600},
        task_always_eager=app.config['CELERY_ALWAYS_EAGER'],
        task_store_eager_result=False,
    )
    celery_app.Task = make_context_task(app, celery_app.Task)

    from routes.auth_routes import auth_bp
    from routes.chat_routes import chat_bp
    from routes.genai_routes import genai_bp
    from routes.portfolio_routes import portfolio_bp
    from routes.retrieval_routes import retrieval_bp
    from routes.review_routes import review_bp
    app.register_blueprint(auth_bp)
    app.register_blueprint(chat_bp)
    app.register_blueprint(genai_bp)
    app.register_blueprint(portfolio_bp)
    app.register_blueprint(retrieval_bp)
    app.register_blueprint(review_bp)

    @login_manager.user_loader
    def load_user(user_id):
        try: return db.session.get(User, int(user_id))
        except (TypeError, ValueError): return None

    @app.get('/health')
    def health():
        return jsonify({'status':'ok','mode':'demo' if app.config['DEMO_MODE'] else 'deployment','task_mode':'eager' if app.config['CELERY_ALWAYS_EAGER'] else 'async'})

    with app.app_context():
        db.create_all()
        if app.config['DEMO_MODE']: seed_demo_users()

    return app


def make_context_task(app: Flask, base_task):
    class ContextTask(base_task):
        abstract = True
        def __call__(self, *args, **kwargs):
            with app.app_context():
                return base_task.__call__(self, *args, **kwargs)
    return ContextTask


def seed_demo_users():
    demo_users = [
        ("alice", "password", "Alice is a beginner investor focused on budgeting, emergency funds, and conservative risk examples."),
        ("ben", "password", "Ben is interested in ETFs, portfolio diversification, and long-term retirement planning examples."),
        ("advisor", "password", "Demo wealth advisor responsible for client reviews."),
    ]
    for username, password, context in demo_users:
        if not User.query.filter_by(username=username).first():
            user = User(username=username, persona_context=context)
            user.set_password(password)
            db.session.add(user)
            if username == "advisor":
                db.session.flush()
                db.session.add(AdvisorGrant(user_id=user.id))
    db.session.commit()
