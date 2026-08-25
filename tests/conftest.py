"""
Life Link - Pytest Configuration and Shared Fixtures
"""

import pytest
from backend.app import create_app
from backend.config import TestingConfig


@pytest.fixture(scope="session")
def app():
    """Create test Flask application instance."""
    app = create_app("testing")
    # For foundation testing against the local database, ensure MYSQL_DB is blood_bank_db if needed
    yield app


@pytest.fixture
def client(app):
    """Create Flask test client."""
    return app.test_client()


@pytest.fixture
def runner(app):
    """Create Flask CLI test runner."""
    return app.test_cli_runner()
