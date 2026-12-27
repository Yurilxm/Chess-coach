"""Acesso ao Stockfish: um processo persistente, protegido por lock."""

import asyncio
import atexit
import subprocess
import threading

import chess
import chess.engine

from chess_logic.game_rules import get_position_info
from chess_logic.repetition import check_repetition_danger
from config.settings import ANALYSIS_DEPTH, MULTI_PV, STOCKFISH_PATH

# Trava de seguranca: nenhuma chamada fica pensando para sempre.
MAX_SECONDS = 10

_engine = None
_engine_lock = threading.Lock()
_loop = None


def _call(coroutine, timeout):
    """Executa no loop da engine.

    O loop roda em uma thread daemon propria: a do SimpleEngine nao e daemon e
    impediria o servidor de encerrar.
    """
    global _loop
    if _loop is None:
        _loop = asyncio.new_event_loop()
        threading.Thread(target=_loop.run_forever, name="stockfish", daemon=True).start()
    return asyncio.run_coroutine_threadsafe(coroutine, _loop).result(timeout)


async def _open_engine():
    _, engine = await chess.engine.popen_uci(
        STOCKFISH_PATH,
        # sem isto o Windows abre um terminal preto quando nao ha console
        creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
    )
    await engine.configure({"Threads": 2, "Hash": 128})
    return engine


def _get_or_create_engine():
    global _engine
    if _engine is None:
        _engine = _call(_open_engine(), timeout=20)
    return _engine


def _close_engine():
    global _engine
    engine, _engine = _engine, None
    if engine is not None:
        try:
            _call(engine.quit(), timeout=2)
        except Exception:
            pass


atexit.register(_close_engine)


def _run(board, limit, multi_pv):
    """Analisa; se o processo tiver morrido, reabre uma vez."""
    for attempt in range(2):
        try:
            engine = _get_or_create_engine()
            return _call(engine.analyse(board, limit, multipv=multi_pv), timeout=MAX_SECONDS + 10)
        except (chess.engine.EngineError, TimeoutError):
            _close_engine()
            if attempt:
                raise


def engine_analysis(fen, depth=ANALYSIS_DEPTH, multi_pv=MULTI_PV):
    """Melhores lances, do melhor para o pior, para quem joga.

    Avaliacao sempre do ponto de vista das BRANCAS:
    [{"Move": uci, "Centipawn": int | None, "Mate": int | None}].
    Retorna None se o FEN for invalido.
    """
    try:
        board = chess.Board(fen)
    except ValueError:
        return None
    if not board.is_valid():
        return None

    with _engine_lock:
        infos = _run(board, chess.engine.Limit(depth=depth, time=MAX_SECONDS), multi_pv)

    moves = []
    for info in infos:
        if not info.get("pv"):
            continue
        score = info["score"].white()
        moves.append({"Move": info["pv"][0].uci(), "Centipawn": score.score(), "Mate": score.mate()})
    return moves


def analyze_position(fen: str, depth: int = ANALYSIS_DEPTH, multi_pv: int = MULTI_PV, history_fens: list = None):
    """Analise de posicao usando engine persistente."""
    warnings = []
    try:
        pos_info = get_position_info(fen)
        if pos_info:
            if pos_info["is_checkmate"]:
                winner = "b" if pos_info["turn"] == "white" else "w"
                return {"best_move": None, "evaluation": {"type": "mate", "value": 0, "winner": winner}, "top_moves": [], "lines": [], "warnings": ["Xeque-mate!"]}
            if pos_info["is_stalemate"]:
                return {"best_move": None, "evaluation": {"type": "cp", "value": 0}, "top_moves": [], "lines": [], "warnings": ["Empate por afogamento."]}
            if pos_info["is_insufficient_material"]:
                return {"best_move": None, "evaluation": {"type": "cp", "value": 0}, "top_moves": [], "lines": [], "warnings": ["Material insuficiente."]}
            if pos_info["can_claim_fifty_moves"]:
                warnings.append("Regra dos 50 lances disponivel.")
            if pos_info["can_claim_threefold"]:
                warnings.append("Repeticao tripla disponivel.")

        dangerous_moves = []
        if history_fens:
            dangerous_moves = check_repetition_danger(fen, history_fens)
            if dangerous_moves:
                warnings.append("Alguns lances podem levar a empate por repeticao.")

        top = engine_analysis(fen, depth=depth, multi_pv=multi_pv)

        if top is None:
            return {"best_move": None, "evaluation": {"type": "cp", "value": 0}, "top_moves": [], "lines": [], "warnings": ["FEN invalido."]}

        lines = []
        for entry in top:
            move = entry.get("Move")
            if not move:
                continue
            is_dangerous = move in dangerous_moves
            if entry.get("Mate") is not None:
                evaluation = {"type": "mate", "value": entry["Mate"]}
            else:
                cp_value = entry.get("Centipawn") or 0
                if is_dangerous and cp_value > -50:
                    cp_value = max(cp_value - 80, -50)
                evaluation = {"type": "cp", "value": cp_value}
            lines.append({"move": move, "evaluation": evaluation, "dangerous": is_dangerous})

        if not lines:
            return {"best_move": None, "evaluation": {"type": "cp", "value": 0}, "top_moves": [], "lines": [], "warnings": warnings + ["Nenhum lance legal."]}

        safe_lines = [l for l in lines if not l.get("dangerous")]
        dangerous_lines = [l for l in lines if l.get("dangerous")]
        sorted_lines = safe_lines + dangerous_lines

        return {"best_move": sorted_lines[0]["move"], "evaluation": sorted_lines[0]["evaluation"], "top_moves": [line["move"] for line in sorted_lines], "lines": [{"move": l["move"], "evaluation": l["evaluation"]} for l in sorted_lines], "warnings": warnings}
    except Exception as e:
        print(f"Erro: {e}")
        return {"best_move": None, "evaluation": {"type": "cp", "value": 0}, "top_moves": [], "lines": [], "warnings": [str(e)]}
