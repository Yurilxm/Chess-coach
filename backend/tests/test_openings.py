"""Livro de aberturas do bot (chess_logic/openings.py)."""

import chess
import pytest

from chess_logic.openings import OPENING_LINES, get_opening_moves
from config.settings import DIFFICULTY_LEVELS

START = chess.STARTING_FEN


def as_history(ucis):
    return [{"from": u[:2], "to": u[2:4], "promotion": u[4:]} for u in ucis]


def replies(level, played):
    return {get_opening_moves("x", level, as_history(played)) for _ in range(300)}


@pytest.mark.parametrize("line", OPENING_LINES, ids=lambda line: line["name"])
def test_linhas_sao_legais(line):
    board = chess.Board()
    for uci in line["moves"]:
        board.push_uci(uci)
    assert line["level"] in DIFFICULTY_LEVELS
    assert line["weight"] > 0


def test_bot_varia_o_primeiro_lance():
    primeiros = {get_opening_moves(START, 5, []) for _ in range(300)}
    assert {"e2e4", "d2d4", "c2c4"} <= primeiros


def test_bot_varia_a_resposta():
    """Regressao: respondia sempre c5 a 1.e4 e sempre d5 a 1.d4."""
    assert {"e7e5", "c7c5", "e7e6", "c7c6"} <= replies(5, ["e2e4"])
    assert {"d7d5", "g8f6"} <= replies(5, ["d2d4"])


def test_nivel_baixo_so_usa_linhas_do_seu_nivel():
    assert "c7c5" not in replies(1, ["e2e4"])


def test_livro_termina_no_limite_do_nivel():
    linha = OPENING_LINES[0]["moves"]
    limite = DIFFICULTY_LEVELS[1]["book"]
    assert get_opening_moves("x", 1, as_history(linha[:limite])) is None
    assert get_opening_moves("x", 8, as_history(linha[:limite])) is not None


def test_fora_do_livro_retorna_none():
    assert get_opening_moves("x", 5, as_history(["a2a3", "a7a6"])) is None


def test_fen_importado_sem_historico_nao_usa_livro():
    assert get_opening_moves("4k3/8/8/8/8/8/8/4K2R w K - 0 1", 5, []) is None
    assert get_opening_moves(START, 5, None) is not None
