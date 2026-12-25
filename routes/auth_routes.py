from flask import Blueprint, render_template, request, redirect, url_for, flash, current_app, abort, session
from flask_login import login_user, logout_user, login_required, current_user
from models.db_models import User
from extensions import db
from services.session_security import new_csrf_token

auth_bp = Blueprint("auth", __name__)

@auth_bp.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        user = User.query.filter_by(username=username).first()
        demo_password = username.lower() in {'alice','ben','advisor'} and password == 'password'
        if user and user.check_password(password) and (current_app.config['DEMO_MODE'] or not demo_password):
            login_user(user)
            session['csrf_token'] = new_csrf_token()
            return redirect(url_for("chat.home"))
        flash("Invalid username or password.")
    return render_template("login.html")

@auth_bp.route("/register", methods=["POST"])
def register():
    if not current_app.config['DEMO_MODE']: abort(403)
    username = request.form.get("username", "").strip()
    password = request.form.get("password", "")
    persona_context = request.form.get("persona_context", "").strip()
    if not username or not password or len(username)>80 or len(password)>256 or len(persona_context)>1000:
        flash("Username and password are required.")
        return redirect(url_for("auth.login"))
    if username.lower() in {"advisor", "alice", "ben"}:
        flash("This username is reserved.")
        return redirect(url_for("auth.login"))
    if User.query.filter_by(username=username).first():
        flash("Username already exists.")
        return redirect(url_for("auth.login"))
    user = User(username=username, persona_context=persona_context)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    login_user(user)
    session['csrf_token'] = new_csrf_token()
    return redirect(url_for("chat.home"))

@auth_bp.route("/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    session.clear()
    return redirect(url_for("auth.login"))
