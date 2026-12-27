"""O aplicativo de um clique: tela e API no mesmo endereco, e fim automatico."""

import pytest
from fastapi.testclient import TestClient

import desktop


@pytest.fixture
def client(tmp_path):
    (tmp_path / "assets").mkdir()
    (tmp_path / "assets" / "app.js").write_text("ok")
    (tmp_path / "index.html").write_text("<body><div id='root'></div></body>")
    (tmp_path / "favicon.svg").write_text("<svg/>")
    return TestClient(desktop.create_app(desktop.Windows(), tmp_path), base_url="http://localhost")


def test_serve_a_tela_com_o_sinal_de_janela_aberta(client):
    html = client.get("/").text
    assert "id='root'" in html
    assert "/desktop/alive" in html


def test_serve_arquivos_e_api_no_mesmo_endereco(client):
    assert client.get("/assets/app.js").text == "ok"
    assert client.get("/favicon.svg").status_code == 200
    assert client.get("/outro.svg").status_code == 404
    assert client.get("/health").json()["status"] == "ok"
    assert client.post("/play", json={"fen": 1}).status_code == 422


def test_recusa_outro_dominio(client):
    assert client.get("/health", headers={"host": "site-malicioso.com"}).status_code == 400


def test_encerra_so_depois_que_todas_as_janelas_fecham(monkeypatch):
    now = [0.0]
    monkeypatch.setattr(desktop.time, "monotonic", lambda: now[0])
    windows = desktop.Windows()
    windows.opened()
    windows.opened()
    now[0] = 9999
    windows.closed()
    assert not windows.expired()
    windows.closed()
    assert not windows.expired()  # folga para recarregar a pagina
    now[0] += desktop.CLOSED_SECONDS + 1
    assert windows.expired()


def test_encerra_se_nenhuma_janela_aparecer(monkeypatch):
    now = [0.0]
    monkeypatch.setattr(desktop.time, "monotonic", lambda: now[0])
    windows = desktop.Windows()
    assert not windows.expired()
    now[0] = desktop.FIRST_WINDOW_SECONDS + 1
    assert windows.expired()


def test_tela_so_e_remontada_quando_muda(tmp_path, monkeypatch):
    for name in ("index.html", "package-lock.json", "vite.config.js"):
        (tmp_path / name).write_text("a")
    (tmp_path / "src").mkdir()
    (tmp_path / "public").mkdir()
    monkeypatch.setattr(desktop, "FRONTEND", tmp_path)
    before = desktop.frontend_fingerprint()
    assert desktop.frontend_fingerprint() == before
    (tmp_path / "src" / "novo.js").write_text("b")
    assert desktop.frontend_fingerprint() != before
