import pytest

from backend.core import mysql_tls


@pytest.fixture(autouse=True)
def clean_tls_environment(monkeypatch):
    monkeypatch.delenv("MYSQL_SSL_CA", raising=False)
    monkeypatch.delenv("RENDER", raising=False)


def test_local_mariadb_does_not_use_tidb_ca():
    assert mysql_tls.mysql_tls_options() == {}


def test_render_uses_bundled_ca(monkeypatch):
    monkeypatch.setenv("RENDER", "true")
    assert mysql_tls.mysql_tls_options() == {"ssl": {"ca": str(mysql_tls.BUNDLED_CA)}}


def test_custom_ca_takes_precedence_on_render(monkeypatch, tmp_path):
    ca = tmp_path / "custom.pem"
    ca.touch()
    monkeypatch.setenv("RENDER", "true")
    monkeypatch.setenv("MYSQL_SSL_CA", str(ca))
    assert mysql_tls.mysql_tls_options() == {"ssl": {"ca": str(ca)}}


def test_bad_ca_fails_instead_of_silently_omitting_tls(monkeypatch, tmp_path):
    monkeypatch.setenv("MYSQL_SSL_CA", str(tmp_path / "missing.pem"))
    with pytest.raises(FileNotFoundError):
        mysql_tls.mysql_tls_options()
