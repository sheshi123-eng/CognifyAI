from backend.routes import api
from flask import Flask, jsonify, render_template
from flask_cors import CORS

from config import Config
from database.db import initialize_database


def create_app():
    app = Flask(__name__)
    app.register_blueprint(api, url_prefix="/api")
    app.config.from_object(Config)

    CORS(app)

    initialize_database()

    @app.route("/")
    def home():
        return render_template("index.html")

    @app.route("/api/health")
    def health():
        return jsonify({
            "success": True,
            "message": "CognifyAI backend is running!"
        })

    return app


app = create_app()


if __name__ == "__main__":
    app.run(debug=True)
