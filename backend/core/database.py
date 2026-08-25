"""
Life Link - Database & Transaction Management
Provides MariaDB connection lifecycle, centralized transaction boundaries,
and repository query helpers.
"""

import functools
import logging
from contextlib import contextmanager
import MySQLdb
import MySQLdb.cursors
from flask import g, current_app

from backend.core.errors import DatabaseError

logger = logging.getLogger(__name__)


class Database:
    """Database connection manager for MariaDB."""

    def __init__(self, app=None):
        self.app = app
        if app is not None:
            self.init_app(app)

    def init_app(self, app):
        """Register teardown handlers with Flask application."""
        app.teardown_appcontext(self.teardown)

    def get_connection(self):
        """
        Get or create a request-scoped MariaDB connection.
        Reuses the existing connection within the same Flask application context.
        """
        if "db_conn" not in g:
            config = current_app.config
            try:
                g.db_conn = MySQLdb.connect(
                    host=config["MYSQL_HOST"],
                    port=config["MYSQL_PORT"],
                    user=config["MYSQL_USER"],
                    passwd=config["MYSQL_PASSWORD"],
                    db=config["MYSQL_DB"],
                    charset="utf8mb4",
                    autocommit=False,  # Transactions managed explicitly
                    cursorclass=MySQLdb.cursors.DictCursor
                )
            except MySQLdb.Error as e:
                logger.error("Failed to connect to MariaDB (%s:%s/%s): %s",
                             config.get("MYSQL_HOST"), config.get("MYSQL_PORT"), config.get("MYSQL_DB"), e)
                raise DatabaseError(f"Database connection error: {e}") from e

        return g.db_conn

    def teardown(self, exception=None):
        """Close connection at the end of the Flask application context."""
        conn = g.pop("db_conn", None)
        if conn is not None:
            try:
                if exception is not None:
                    conn.rollback()
                conn.close()
            except Exception as e:
                logger.warning("Error closing database connection during teardown: %s", e)


db = Database()


def get_db():
    """Helper to retrieve the active request connection."""
    return db.get_connection()


@contextmanager
def transaction_context(conn=None):
    """
    Context manager for explicit transaction scopes.
    Commits on clean exit, rolls back on exception.
    """
    if conn is None:
        conn = get_db()

    # Track if this context manager owns the transaction commit
    is_outermost = not getattr(g, "_in_transaction", False)
    if is_outermost:
        g._in_transaction = True

    try:
        yield conn
        if is_outermost:
            conn.commit()
    except Exception as e:
        if is_outermost:
            try:
                conn.rollback()
                logger.info("Transaction successfully rolled back due to error: %s", e)
            except Exception as rb_err:
                logger.error("Failed to rollback transaction: %s", rb_err)
        raise
    finally:
        if is_outermost:
            g._in_transaction = False


def transactional(func):
    """
    Decorator for Domain Services to own transaction boundaries.
    Wraps service method in an atomic database transaction.
    """
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        with transaction_context():
            return func(*args, **kwargs)
    return wrapper


def execute_query(query, params=None, fetch="all", cursor=None, conn=None):
    """
    Execute a parameterized SQL query safely.
    Repositories should use this or the active cursor.
    """
    should_close_cursor = False
    if cursor is None:
        if conn is None:
            conn = get_db()
        cursor = conn.cursor()
        should_close_cursor = True

    try:
        cursor.execute(query, params or ())
        if fetch == "all":
            return cursor.fetchall()
        elif fetch == "one":
            return cursor.fetchone()
        elif fetch == "scalar":
            row = cursor.fetchone()
            if row:
                return next(iter(row.values()))
            return None
        elif fetch == "none":
            return cursor.rowcount
        return cursor
    finally:
        if should_close_cursor:
            cursor.close()
