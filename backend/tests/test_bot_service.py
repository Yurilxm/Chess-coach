"""Escolha do lance do bot (services/bot_service.py)."""

import random

import chess
import pytest

from config.settings import DIFFICULTY_LEVELS
from services import bot_service
from services.bot_service import choose_move, play_bot_move

START = chess.STARTING_FEN


def entry(move, cp=None, mate=None):
    return {"Move": move, "Centipawn": cp, "Mate": mate}


def picks(fen, moves, level, n=400, history=None):
    rng = random.Random(1)
    return [choose_move(fen, moves, DIFFICULTY_LEVELS[level], history, rng) for _ in range(n)]


def test_niveis_ficam_mais_fortes_em_ordem():
    levels = [DIFFICULTY_LEVELS[k] for k in sorted(DIFFICULTY_LEVELS)]
    assert sorted(DIFFICULTY_LEVELS) == list(range(1, 9))
    for weak, strong in zip(levels, levels[1:]):
        assert strong["depth"] > weak["depth"]
        assert strong["noise"] < weak["noise"]
        assert strong["max_loss"] < weak["max_loss"]


def test_nivel_maximo_sempre_joga_o_melhor():
    moves = [entry("e2e4", 30), entry("d2d4", 29)]
    assert set(picks(START, moves, 8)) == {"e2e4"}


def test_erro_diminui_com_o_nivel():
    moves = [entry("e2e4", 30), entry("d2d4", -20), entry("a2a3", -70), entry("g2g4", -170)]
    best = [picks(START, moves, level).count("e2e4") for level in range(1, 9)]
    assert best == sorted(best)
    assert best[0] < 250 and best[-1] == 400


def test_nunca_passa_do_erro_maximo():
    moves = [entry("e2e4", 0), entry("g2g4", -400)]
    assert set(picks(START, moves, 3)) == {"e2e4"}


def test_pretas_usam_o_sinal_certo():
    fen = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
    moves = [entry("e7e5", 30), entry("g7g5", 300)]  # avaliacao das brancas
    assert set(picks(fen, moves, 5)) == {"e7e5"}


def test_mate_em_1_iniciante_as_vezes_perde_forte_nunca():
    fen = "7k/R7/8/8/8/8/1R6/4K3 w - - 0 1"
    moves = [entry("b2b8", mate=1), entry("b2b7", 900), entry("b2b6", 900)]
    assert set(picks(fen, moves, 5)) == {"b2b8"}
    seen = picks(fen, moves, 1).count("b2b8")
    assert 100 < seen < 220


def test_recaptura_e_mais_facil_de_ver():
    fen = "rnbqkbnr/ppp1pppp/8/3P4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 2"
    moves = [entry("d8d5", 0), entry("g8f6", 60), entry("a7a6", 100), entry("h7h6", 100)]
    com = picks(fen, moves, 2, history=[{"from": "e4", "to": "d5"}]).count("d8d5")
    sem = picks(fen, moves, 2).count("d8d5")
    assert com > sem


def test_play_bot_move_sem_lances_ou_engine(monkeypatch):
    monkeypatch.setattr(bot_service, "engine_analysis", lambda *a, **k: None)
    assert play_bot_move("4k3/8/8/8/8/8/8/4K2R w K - 0 1", 3, []) is None
    assert play_bot_move("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", 3, []) is None


@pytest.mark.parametrize("difficulty", [1000, -1])
def test_nivel_desconhecido_usa_o_padrao(difficulty):
    assert play_bot_move(START, difficulty, [])["move"]
