"""Regressoes da logica da revisao: melhor lance, mates e repeticao.

Engine mockada por posicao. NAO chama Stockfish real.
"""

import chess
import pytest
from services.review_service import review_game


def montar_historico(sans):
    board = chess.Board()
    out = []
    for san in sans:
        move = board.parse_san(san)
        color = "w" if board.turn == chess.WHITE else "b"
        board.push(move)
        out.append({
            "from": chess.square_name(move.from_square),
            "to": chess.square_name(move.to_square),
            "san": san, "color": color, "after": board.fen(),
        })
    return out


@pytest.fixture
def engine_por_lance(monkeypatch):
    """Recebe {numero_de_meios_lances: top_move}; o resto e posicao igual."""
    def _install(por_ply):
        def fake(fen, **kwargs):
            board = chess.Board(fen)
            ply = (board.fullmove_number - 1) * 2 + (0 if board.turn else 1)
            padrao = {"Move": next(iter(board.legal_moves)).uci(), "Centipawn": 0, "Mate": None}
            return [por_ply.get(ply, padrao)]
        monkeypatch.setattr("services.review_service.engine_analysis", fake)
    return _install


def test_best_move_e_legal_para_quem_jogou(engine_por_lance):
    """best_move e a alternativa do jogador, nao a resposta do adversario."""
    engine_por_lance({})
    historico = montar_historico(["e4", "e5", "Nf3", "Nc6", "Bb5"])
    resultado = review_game(historico, "w")
    board = chess.Board()
    for m in resultado["all_moves"]:
        assert chess.Move.from_uci(m["best_move"]) in board.legal_moves
        board.push_uci(m["move_uci"])


def test_lance_igual_ao_da_engine_e_best(engine_por_lance):
    engine_por_lance({0: {"Move": "e2e4", "Centipawn": 30, "Mate": None}})
    resultado = review_game(montar_historico(["e4", "e5"]), "w")
    assert resultado["all_moves"][0]["category"] == "best"
    assert resultado["stats"]["best_moves"] == 1


def test_permitir_mate_e_blunder(engine_por_lance):
    """3...Nf6?? permite Qxf7#. Antes saia como 'good' com 100% de precisao."""
    engine_por_lance({
        5: {"Move": "g7g6", "Centipawn": 20, "Mate": None},
        6: {"Move": "h5f7", "Centipawn": None, "Mate": 1},
    })
    historico = montar_historico(["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"])
    resultado = review_game(historico, "b")
    nf6 = resultado["all_moves"][5]
    assert nf6["category"] == "blunder"
    assert nf6["best_move"] == "g7g6"
    assert resultado["stats"]["accuracy"] < 100


def test_lance_de_mate_entra_na_revisao_como_melhor(engine_por_lance):
    engine_por_lance({6: {"Move": "h5f7", "Centipawn": None, "Mate": 1}})
    historico = montar_historico(["e4", "e5", "Bc4", "Nc6", "Qh5", "Nf6", "Qxf7#"])
    ultimo = review_game(historico, "w")["all_moves"][-1]
    assert ultimo["move_uci"] == "h5f7"
    assert ultimo["cp_loss"] == 0
    assert ultimo["evaluation"] == {"type": "mate", "value": 0, "winner": "w"}


def test_melhora_na_avaliacao_nao_e_erro(engine_por_lance):
    engine_por_lance({
        0: {"Move": "d2d4", "Centipawn": 0, "Mate": None},
        1: {"Move": "e7e5", "Centipawn": 250, "Mate": None},
    })
    resultado = review_game(montar_historico(["e4", "e5"]), "w")
    assert resultado["all_moves"][0]["cp_loss"] == 0
    assert resultado["stats"]["blunders"] == 0


def test_repeticao_tripla_e_empate(engine_por_lance):
    engine_por_lance({})
    historico = montar_historico(["Nf3", "Nf6", "Ng1", "Ng8"] * 2)
    resultado = review_game(historico, "w")
    assert resultado["result"] == "Empate"
    assert resultado["result_reason"] == "Repetição tripla"


def test_desistencia_e_derrota(engine_por_lance):
    engine_por_lance({})
    resultado = review_game(montar_historico(["e4", "e5"]), "w", resigned=True)
    assert resultado["result"] == "Derrota"
    assert resultado["result_reason"] == "Desistência"
