"""Escolha do lance do bot.

O bot avalia os lances com pouca profundidade (nao ve tudo) e soma um ruido a
cada avaliacao (julga mal). O erro sai plausivel: capturas e recapturas obvias
quase nunca sao perdidas, e lances muito ruins raramente sao escolhidos.
"""

import random

import chess

from chess_logic.openings import get_opening_moves
from config.settings import DEFAULT_DIFFICULTY, DIFFICULTY_LEVELS
from services.stockfish_service import engine_analysis

# Acima disto a partida ja esta decidida: +15 e +20 valem o mesmo.
CP_CAP = 1000


def _as_response(uci):
    return {"move": uci, "from_square": uci[:2], "to_square": uci[2:4], "promotion": uci[4:] or None}


def _score(entry, sign):
    """Avaliacao para quem joga; mate mais rapido vale mais."""
    mate = entry.get("Mate")
    if mate is not None:
        mate *= sign
        return CP_CAP + 200 - min(mate, 100) if mate > 0 else -CP_CAP - 200 - max(mate, -100)
    return max(-CP_CAP, min(CP_CAP, sign * (entry.get("Centipawn") or 0)))


def _last_square(history):
    return (history[-1] or {}).get("to") if history else None


def choose_move(fen, moves, config, history=None, rng=random):
    """Escolhe entre os lances avaliados pela engine, com erro humano."""
    board = chess.Board(fen)
    sign = 1 if board.turn == chess.WHITE else -1
    scored = [(m["Move"], _score(m, sign)) for m in moves]
    best_move, best = max(scored, key=lambda s: s[1])

    if config["noise"] == 0:
        return best_move
    if best >= CP_CAP + 199:  # mate em 1
        if rng.random() < config["mate_seen"]:
            return best_move
        scored = [s for s in scored if s[1] < CP_CAP + 199] or scored
        best = max(s[1] for s in scored)

    recapture_square = _last_square(history)
    chosen, chosen_value = best_move, float("-inf")
    for uci, score in scored:
        if best - score > config["max_loss"]:
            continue
        move = chess.Move.from_uci(uci)
        value = score + rng.gauss(0, config["noise"])
        if board.is_capture(move):
            # Captura salta aos olhos; recaptura, mais ainda.
            value += config["noise"] * (0.8 if uci[2:4] == recapture_square else 0.3)
        if value > chosen_value:
            chosen, chosen_value = uci, value
    return chosen


def play_bot_move(fen: str, difficulty: int = DEFAULT_DIFFICULTY, history: list = None):
    config = DIFFICULTY_LEVELS.get(difficulty, DIFFICULTY_LEVELS[DEFAULT_DIFFICULTY])
    try:
        opening_move = get_opening_moves(fen, difficulty, history)
        if opening_move:
            return _as_response(opening_move)

        board = chess.Board(fen)
        legal = board.legal_moves.count()
        if not legal:
            return None
        multi_pv = min(legal, config["candidates"])
        moves = engine_analysis(fen, depth=config["depth"], multi_pv=multi_pv)
        if not moves:
            return None
        return _as_response(choose_move(fen, moves, config, history))
    except Exception as e:
        print(f"Erro ao jogar como bot: {e}")
        return None
