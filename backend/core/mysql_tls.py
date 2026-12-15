"""Select database TLS options consistently for the app and migrations."""

import os
from pathlib import Path

BUNDLED_CA = Path(__file__).resolve().parents[2] / "isrgrootx1.pem"


def mysql_tls_options():
    """Use a configured CA or the bundled CA on Render only."""
    configured_ca = os.getenv("MYSQL_SSL_CA")
    if configured_ca:
        ca = Path(configured_ca)
    elif os.getenv("RENDER") == "true":
        ca = BUNDLED_CA
    else:
        return {}

    if not ca.is_file():
        raise FileNotFoundError(f"MySQL CA certificate not found: {ca}")

    return {"ssl": {"ca": str(ca)}}
