"""Chess Coach como aplicativo: um clique abre tudo em uma janela propria.

O atalho (criado por desktop/criar-atalho.ps1) roda este arquivo com o
pythonw do venv, sem terminal. Um unico processo entrega a tela e a API, e
encerra sozinho depois que a janela e fechada.

Usa a porta 5173, a mesma do modo de desenvolvimento, porque o navegador
guarda historico e progresso por endereco: assim eles aparecem nos dois.
"""

import asyncio
import ctypes
import hashlib
import json
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"
BUILD = FRONTEND / "build"
LOG = ROOT / "desktop" / "chess-coach.log"

PORT = 5173
URL = f"http://localhost:{PORT}"
NO_WINDOW = getattr(subprocess, "CREATE_NO_WINDOW", 0)

FIRST_WINDOW_SECONDS = 90   # tempo para a janela aparecer
CLOSED_SECONDS = 20         # folga para recarregar a pagina
ALIVE_SCRIPT = b"<script>new EventSource('/desktop/alive')</script></body>"


# ---------------------------------------------------------------- tela
def frontend_fingerprint():
    """Muda sempre que algum arquivo da tela muda, inclusive ao trocar de branch."""
    files = [FRONTEND / name for name in ("index.html", "package-lock.json", "vite.config.js")]
    for folder in ("src", "public"):
        files += sorted(p for p in (FRONTEND / folder).rglob("*") if p.is_file())
    digest = hashlib.sha256()
    for path in files:
        stat = path.stat()
        digest.update(f"{path.relative_to(FRONTEND)}|{stat.st_size}|{stat.st_mtime_ns}\n".encode())
    return digest.hexdigest()


def build_frontend():
    """Monta a tela so quando ela mudou desde a ultima vez."""
    marker = BUILD / ".fingerprint"
    current = frontend_fingerprint()
    if marker.exists() and marker.read_text() == current:
        return
    node = shutil.which("node")
    vite = FRONTEND / "node_modules" / "vite" / "bin" / "vite.js"
    if not node or not vite.exists():
        raise RuntimeError("Falta o Node.js ou a pasta node_modules. Rode dev.ps1 uma vez para instalar.")
    subprocess.run(
        [node, str(vite), "build", "--outDir", str(BUILD), "--emptyOutDir"],
        cwd=FRONTEND, env={**os.environ, "VITE_API_URL": URL},
        stdout=sys.stdout, stderr=sys.stderr, stdin=subprocess.DEVNULL,
        creationflags=NO_WINDOW, check=True,
    )
    marker.write_text(current)


# ------------------------------------------------------------ servidor
class Windows:
    """Conta as janelas abertas; cada uma mantem uma conexao em /desktop/alive."""

    def __init__(self):
        self.open = 0
        self.deadline = time.monotonic() + FIRST_WINDOW_SECONDS

    def opened(self):
        self.open += 1

    def closed(self):
        self.open -= 1
        self.deadline = time.monotonic() + CLOSED_SECONDS

    def expired(self):
        return self.open == 0 and time.monotonic() > self.deadline


def create_app(windows, build=BUILD):
    from fastapi import FastAPI
    from fastapi.responses import FileResponse, HTMLResponse, Response, StreamingResponse
    from fastapi.staticfiles import StaticFiles

    from main import app as api

    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)

    @app.get("/desktop/health")
    async def health():
        return {"app": "chess-coach"}

    @app.get("/desktop/alive")
    async def alive():
        async def beat():
            windows.opened()
            try:
                while True:
                    yield ": ok\n\n"
                    await asyncio.sleep(5)
            finally:
                windows.closed()
        return StreamingResponse(beat(), media_type="text/event-stream")

    @app.get("/")
    async def index():
        html = (build / "index.html").read_bytes().replace(b"</body>", ALIVE_SCRIPT)
        return HTMLResponse(html, headers={"Cache-Control": "no-cache"})

    @app.get("/{name}.svg")
    async def icon(name: str):
        # so nomes que existem na pasta: nada do pedido vira caminho
        found = {p.stem: p for p in build.glob("*.svg")}.get(name)
        return FileResponse(found) if found else Response(status_code=404)

    app.mount("/assets", StaticFiles(directory=build / "assets"))
    app.mount("/", api)
    return app


async def serve(sock, windows):
    import uvicorn

    server = uvicorn.Server(uvicorn.Config(create_app(windows), log_level="warning"))

    async def close_when_unused():
        while not windows.expired():
            await asyncio.sleep(1)
        server.should_exit = True

    async def open_when_ready():
        while not server.started:
            await asyncio.sleep(0.05)
        open_window()

    tasks = [asyncio.create_task(close_when_unused()), asyncio.create_task(open_when_ready())]
    await server.serve(sockets=[sock])
    for task in tasks:
        task.cancel()


def someone_listening():
    """Testa IPv4 e IPv6: o Vite pode ocupar so um dos dois."""
    for host in ("127.0.0.1", "::1"):
        try:
            socket.create_connection((host, PORT), timeout=0.5).close()
            return True
        except OSError:
            pass
    return False


def is_chess_coach():
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{PORT}/desktop/health", timeout=2) as reply:
            return json.load(reply).get("app") == "chess-coach"
    except (OSError, ValueError):
        return False


# -------------------------------------------------------------- janela
def default_browser():
    """chrome.exe, msedge.exe ou brave.exe, conforme o navegador padrao."""
    import winreg

    base = r"Software\Microsoft\Windows\Shell\Associations\UrlAssociations\https"
    names = {"Chrome": "chrome.exe", "MSEdge": "msedge.exe", "Brave": "brave.exe"}
    for key in (r"\UserChoiceLatest\ProgId", r"\UserChoice"):
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, base + key) as handle:
                prog_id = winreg.QueryValueEx(handle, "ProgId")[0]
        except OSError:
            continue
        for prefix, exe in names.items():
            if prog_id.startswith(prefix):
                return exe
    return None


def browser_path(exe):
    import winreg

    for hive in (winreg.HKEY_CURRENT_USER, winreg.HKEY_LOCAL_MACHINE):
        try:
            path = winreg.QueryValue(hive, rf"Software\Microsoft\Windows\CurrentVersion\App Paths\{exe}")
        except OSError:
            continue
        if path and os.path.exists(path.strip('"')):
            return path.strip('"')
    return None


def open_window():
    """Janela sem abas nem barra de endereco; sem Chrome/Edge, abre uma aba comum."""
    for exe in (default_browser(), "chrome.exe", "msedge.exe"):
        path = exe and browser_path(exe)
        if path:
            subprocess.Popen([path, f"--app={URL}", "--window-size=1440,900"])
            return
    os.startfile(URL)


def main():
    if someone_listening():
        if not is_chess_coach():
            raise RuntimeError(
                f"A porta {PORT} ja esta em uso, provavelmente pelo dev.ps1. "
                "Feche as janelas dele e abra de novo."
            )
        open_window()
        return

    sock = socket.socket()
    try:
        sock.bind(("127.0.0.1", PORT))
    except OSError:
        # outro clique ja esta abrindo o aplicativo
        return
    build_frontend()
    asyncio.run(serve(sock, Windows()))


if __name__ == "__main__":
    # o pythonw nao tem terminal: tudo que seria impresso vai para o log
    sys.stdout = sys.stderr = open(LOG, "w", encoding="utf-8", buffering=1)
    try:
        main()
    except Exception as error:
        import traceback

        traceback.print_exc()
        ctypes.windll.user32.MessageBoxW(
            None, f"O Chess Coach nao abriu.\n\n{error}\n\nDetalhes em: {LOG}", "Chess Coach", 0x30
        )
        sys.exit(1)
