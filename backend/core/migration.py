
"""
Life Link - Versioned Database Migration Runner
Scans database/migrations/*.sql, executes unapplied migrations in order,
and records applied versions in the schema_migrations table.
"""

import os
import sys
import logging
from pathlib import Path

import MySQLdb

from backend.config import get_config

logger = logging.getLogger(__name__)


def get_migrations_dir() -> Path:
    """Return the absolute path to the migrations directory."""
    return (
        Path(__file__).resolve().parent.parent.parent
        / "database"
        / "migrations"
    )


def get_connection(config):
    """Create a secure TLS connection to the database."""
    ca_path = Path(
        os.getenv(
            "MYSQL_SSL_CA",
            str(
                Path(__file__).resolve().parents[2]
                / "isrgrootx1.pem"
            )
        )
    )

    if not ca_path.is_file():
        raise FileNotFoundError(
            f"TiDB CA certificate not found: {ca_path}"
        )

    return MySQLdb.connect(
        host=config.MYSQL_HOST,
        port=config.MYSQL_PORT,
        user=config.MYSQL_USER,
        passwd=config.MYSQL_PASSWORD,
        db=config.MYSQL_DB,
        charset="utf8mb4",
        autocommit=False,
        ssl={"ca": str(ca_path)}
    )


def ensure_migration_table(conn):
    """Ensure the schema_migrations tracking table exists."""
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS schema_migrations (
            version VARCHAR(50) PRIMARY KEY,
            description VARCHAR(255) NOT NULL,
            applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        COLLATE=utf8mb4_unicode_ci;
    """)

    conn.commit()
    cursor.close()


def get_applied_migrations(conn) -> set:
    """Return set of applied migration versions."""
    cursor = conn.cursor()
    cursor.execute("SELECT version FROM schema_migrations")

    applied = {row[0] for row in cursor.fetchall()}

    cursor.close()
    return applied


def parse_sql_statements(sql_content: str):
    """
    Split SQL script into individual executable statements.
    Ignores comments and empty lines.
    """
    statements = []
    current_statement = []

    for line in sql_content.splitlines():
        trimmed = line.strip()

        if (
            not trimmed
            or trimmed.startswith("--")
            or trimmed.startswith("#")
        ):
            continue

        current_statement.append(line)

        if trimmed.endswith(";"):
            statement = "\n".join(current_statement).strip()

            if statement.endswith(";"):
                statement = statement[:-1].strip()

            if statement:
                statements.append(statement)

            current_statement = []

    if current_statement:
        statement = "\n".join(current_statement).strip()

        if statement:
            statements.append(statement)

    return statements


def run_migrations(config_name=None):
    """
    Run all pending migrations in database/migrations/.
    Returns list of newly applied migration versions.
    """
    config = get_config(config_name)
    migrations_dir = get_migrations_dir()

    if not migrations_dir.exists():
        logger.warning(
            "Migrations directory not found: %s",
            migrations_dir
        )
        return []

    conn = get_connection(config)

    try:
        ensure_migration_table(conn)
        applied = get_applied_migrations(conn)

        sql_files = sorted(migrations_dir.glob("*.sql"))
        newly_applied = []

        for sql_file in sql_files:
            version = sql_file.stem

            if version in applied:
                continue

            logger.info(
                "Applying migration: %s",
                sql_file.name
            )

            with open(sql_file, "r", encoding="utf-8") as f:
                sql_content = f.read()

            statements = parse_sql_statements(sql_content)
            cursor = conn.cursor()

            try:
                # 001 already creates the canonical relationship
                # on empty databases. Skip legacy migration 004
                # when that relationship already exists.
                if version == "004_align_donor_health_foreign_key":
                    cursor.execute("""
                        SELECT 1
                        FROM information_schema.KEY_COLUMN_USAGE
                        WHERE TABLE_SCHEMA = DATABASE()
                          AND TABLE_NAME = 'donor_health'
                          AND COLUMN_NAME = 'donor_id'
                          AND REFERENCED_TABLE_NAME = 'donors'
                          AND CONSTRAINT_NAME =
                              'fk_donor_health_donor'
                    """)

                    if cursor.fetchone():
                        statements = []

                for statement in statements:
                    cursor.execute(statement)

                cursor.execute(
                    """
                    INSERT INTO schema_migrations
                    (version, description)
                    VALUES (%s, %s)
                    """,
                    (version, f"Migration {sql_file.name}")
                )

                conn.commit()
                newly_applied.append(version)

                logger.info(
                    "Successfully applied migration: %s",
                    sql_file.name
                )

            except Exception as e:
                conn.rollback()

                logger.error(
                    "Migration failed on %s: %s",
                    sql_file.name,
                    e
                )

                raise RuntimeError(
                    f"Migration failed on {sql_file.name}: {e}"
                ) from e

            finally:
                cursor.close()

        return newly_applied

    finally:
        conn.close()


if __name__ == "__main__":
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s [%(levelname)s] %(message)s"
    )

    env = sys.argv[1] if len(sys.argv) > 1 else None

    applied = run_migrations(env)

    print(
        f"Migrations run completed. "
        f"Applied {len(applied)} migrations: {applied}"
    )
