"""
Life Link - Application Extensions
Initializes and binds third-party and custom extensions to Flask app.
"""

from flask_cors import CORS
from backend.core.database import db

cors = CORS()


def init_extensions(app):
    """Initialize all Flask extensions with application instance."""
    db.init_app(app)
    
    # Configure CORS with origins from config
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config.get("CORS_ORIGINS", "*")}},
        supports_credentials=True
    )
