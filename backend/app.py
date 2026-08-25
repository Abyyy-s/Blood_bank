"""
Life Link - Application Factory
Creates and configures the modular Flask application instance.
"""

import os
from flask import Flask, jsonify

from backend.config import get_config
from backend.extensions import init_extensions
from backend.core.errors import register_error_handlers
from backend.core.database import get_db, execute_query
from backend.modules.auth.routes import auth_bp
from backend.modules.donors.routes import donors_bp
from backend.modules.inventory.routes import inventory_bp, donations_bp, blood_units_bp
from backend.modules.lab.routes import lab_bp
from backend.modules.requisitions.routes import requests_bp, allocations_bp
from backend.modules.operations.routes import audit_bp, notifications_bp, reports_bp
from backend.legacy.adapter_routes import legacy_bp


def create_app(config_name=None):
    """
    Application factory for Life Link.
    Initializes configuration, extensions, error handlers, and blueprints.
    """
    app = Flask(
        __name__,
        static_folder="../static",
        template_folder="../templates"
    )

    # 1. Load configuration
    config_class = get_config(config_name)
    app.config.from_object(config_class)

    # 2. Initialize extensions (Database, CORS)
    init_extensions(app)

    # 3. Register centralized domain error handlers
    register_error_handlers(app)

    # 4. Register Canonical /api/v1/ Blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(donors_bp)
    app.register_blueprint(inventory_bp)
    app.register_blueprint(donations_bp)
    app.register_blueprint(blood_units_bp)
    app.register_blueprint(lab_bp)
    app.register_blueprint(requests_bp)
    app.register_blueprint(allocations_bp)
    app.register_blueprint(audit_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(reports_bp)

    # 5. Register Legacy Backward-Compatibility Adapter Blueprint
    app.register_blueprint(legacy_bp)

    # 6. Core health check endpoint
    @app.route("/api/health", methods=["GET"])
    def health_check():
        db_status = "unhealthy"
        try:
            result = execute_query("SELECT 1 AS ok", fetch="scalar")
            if result == 1:
                db_status = "healthy"
        except Exception as e:
            db_status = f"error: {str(e)}"

        return jsonify({
            "status": "healthy" if db_status == "healthy" else "degraded",
            "database": db_status,
            "environment": app.config.get("ENV", "development"),
            "version": "2.0.0-phase4-requisitions-fifo"
        }), 200 if db_status == "healthy" else 503

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(
        host=os.getenv("FLASK_RUN_HOST", "127.0.0.1"),
        port=int(os.getenv("FLASK_RUN_PORT", 5000)),
        debug=app.config.get("DEBUG", False)
    )
