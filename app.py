from app_factory import create_app

app = create_app()

if __name__ == "__main__":
    app.run(host="127.0.0.1" if not app.config['DEMO_MODE'] else "0.0.0.0", port=5000, debug=False)
