"""Same-origin Gunicorn entry point for a synthetic, shared demo."""
import os
from pathlib import Path

from flask import abort, request, send_from_directory, session

from backend.app import create_app
from backend.core.security import verify_csrf_token

DIST = Path(__file__).resolve().parents[1] / 'client' / 'dist'
app = create_app('production')
if not app.config['MYSQL_DB'].endswith('_demo') or not os.environ.get('FLASK_SECRET_KEY'):
    raise RuntimeError('Set FLASK_SECRET_KEY and use a dedicated _demo database.')
app.config.update(ENV='showcase', SESSION_COOKIE_NAME='lifelink_showcase',
                  SESSION_COOKIE_SECURE=os.getenv('DEMO_HTTPS', 'false').lower() == 'true',
                  MAX_CONTENT_LENGTH=65536)


@app.before_request
def demo_boundary():
    if request.endpoint in ('site', 'asset', 'health_check'):
        return
    if not request.path.startswith('/api/v1/'):
        abort(404)
    if request.path in ('/api/v1/auth/profile', '/api/v1/auth/change-password',
                        '/api/v1/auth/profile/change-password') and request.method != 'GET':
        abort(403)
    if request.method in ('POST', 'PUT', 'DELETE', 'PATCH') and session.get('user'):
        if request.endpoint != 'auth_v1.login' and not verify_csrf_token():
            abort(403)


@app.get('/')
@app.get('/login')
@app.get('/app')
@app.get('/app/<path:route>')
def site(route=None):
    return send_from_directory(DIST, 'index.html', max_age=0)


@app.get('/assets/<path:name>')
@app.get('/<any(cells.webp,favicon.svg):name>')
def asset(name):
    if request.path.startswith('/assets/'):
        return send_from_directory(DIST / 'assets', name, max_age=31536000)
    return send_from_directory(DIST, name)
