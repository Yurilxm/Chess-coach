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

TITLE = "Chess Coach"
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
    from starlette.middleware.trustedhost import TrustedHostMiddleware

    from main import app as api

    app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
    # recusa sites que apontem um dominio proprio para este computador
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])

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
        await asyncio.to_thread(open_window)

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


def app_windows():
    """Janelas do aplicativo: titulo exato; em uma aba comum viria o nome do navegador."""
    from ctypes import wintypes

    user32 = ctypes.windll.user32
    found = []

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def visit(handle, _):
        title = ctypes.create_unicode_buffer(64)
        kind = ctypes.create_unicode_buffer(64)
        user32.GetWindowTextW(wintypes.HWND(handle), title, 64)
        user32.GetClassNameW(wintypes.HWND(handle), kind, 64)
        if title.value == TITLE and kind.value.startswith("Chrome_Widget") and user32.IsWindowVisible(wintypes.HWND(handle)):
            found.append(handle)
        return True

    user32.EnumWindows(visit, 0)
    return found


def is_fullscreen(handle):
    """Cobre o monitor inteiro, inclusive a barra de tarefas."""
    from ctypes import wintypes

    class MonitorInfo(ctypes.Structure):
        _fields_ = [("size", wintypes.DWORD), ("monitor", wintypes.RECT),
                    ("work", wintypes.RECT), ("flags", wintypes.DWORD)]

    user32 = ctypes.windll.user32
    user32.MonitorFromWindow.restype = wintypes.HMONITOR
    rect, info = wintypes.RECT(), MonitorInfo(size=ctypes.sizeof(MonitorInfo))
    user32.GetWindowRect(wintypes.HWND(handle), ctypes.byref(rect))
    monitor = user32.MonitorFromWindow(wintypes.HWND(handle), 2)
    user32.GetMonitorInfoW(wintypes.HMONITOR(monitor), ctypes.byref(info))
    full = info.monitor
    return (rect.left, rect.top, rect.right, rect.bottom) == (full.left, full.top, full.right, full.bottom)


def make_fullscreen(before, seconds=15):
    """Aperta F11 na janela nova: o navegador ignora --start-fullscreen se ja estava aberto."""
    from ctypes import wintypes

    WM_KEYDOWN, WM_KEYUP, VK_F11 = 0x0100, 0x0101, 0x7A
    user32 = ctypes.windll.user32
    limit = time.monotonic() + seconds
    while time.monotonic() < limit:
        new = [handle for handle in app_windows() if handle not in before]
        if new:
            time.sleep(0.5)  # a janela ainda pode estar entrando em tela cheia sozinha
            if is_fullscreen(new[0]):
                return True
            user32.PostMessageW(wintypes.HWND(new[0]), WM_KEYDOWN, VK_F11, 0x00570001)
            user32.PostMessageW(wintypes.HWND(new[0]), WM_KEYUP, VK_F11, 0xC0570001 - (1 << 32))
            time.sleep(1)
            if is_fullscreen(new[0]):
                return True
        time.sleep(0.1)
    return False


def open_window(extra=()):
    """Tela cheia, sem abas nem barras; sem Chrome/Edge, abre uma aba comum."""
    for exe in (default_browser(), "chrome.exe", "msedge.exe"):
        path = exe and browser_path(exe)
        if path:
            before = app_windows()
            subprocess.Popen([path, f"--app={URL}", "--start-fullscreen", "--window-size=1440,900", *extra])
            if not make_fullscreen(before):
                print("A janela abriu, mas nao entrou em tela cheia.")
            return
    os.startfile(URL)


def show_window():
    """Segundo clique no icone: volta para a janela aberta em vez de criar outra."""
    from ctypes import wintypes

    opened = app_windows()
    if not opened:
        open_window()
        return
    user32 = ctypes.windll.user32
    if user32.IsIconic(wintypes.HWND(opened[0])):
        user32.ShowWindow(wintypes.HWND(opened[0]), 9)
    user32.SetForegroundWindow(wintypes.HWND(opened[0]))


def main():
    if someone_listening():
        if not is_chess_coach():
            raise RuntimeError(
                f"A porta {PORT} ja esta em uso, provavelmente pelo dev.ps1. "
                "Feche as janelas dele e abra de novo."
            )
        show_window()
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
