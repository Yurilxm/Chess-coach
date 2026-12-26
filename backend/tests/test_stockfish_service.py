
"""
Testes para services/stockfish_service.py — funcao analyze_position.

Usa mock da engine. NAO chama o binario real do Stockfish.

O teste de integracao com a engine real fica em arquivo separado
(test_stockfish_integration.py) e e pulado se o binario nao existir.
"""

import pytest
from services.stockfish_service import analyze_position


class FakeStockfishEngine:
    """Devolve lances fixos por FEN, sem processo real."""

    def __init__(self, top_moves_by_fen=None):
        self.top_moves_by_fen = top_moves_by_fen or {}
        self.set_fen_calls = []

    def __call__(self, fen, depth=None, multi_pv=3):
        self.set_fen_calls.append(fen)
        if fen not in self.top_moves_by_fen:
            return None
        return self.top_moves_by_fen[fen][:multi_pv]


@pytest.fixture
def mock_engine(monkeypatch):
    def _install(engine):
        monkeypatch.setattr("services.stockfish_service.engine_analysis", engine)
        return engine
    return _install


# ------------------------------------------------------------
# Fim de jogo — retorno antecipado, sem chamar engine
# ------------------------------------------------------------

def test_xeque_mate_retorna_imediato(fen_checkmate, mock_engine):
    engine = mock_engine(FakeStockfishEngine())
    resultado = analyze_position(fen_checkmate)
    assert resultado["best_move"] is None
    assert resultado["evaluation"]["type"] == "mate"
    assert resultado["evaluation"]["value"] == 0
    vencedor = "b" if fen_checkmate.split(" ")[1] == "w" else "w"
    assert resultado["evaluation"]["winner"] == vencedor
    assert "Xeque-mate!" in resultado["warnings"]
    # engine nao deve ter sido usada
    assert engine.set_fen_calls == []


def test_afogamento_retorna_imediato(fen_stalemate, mock_engine):
    mock_engine(FakeStockfishEngine())
    resultado = analyze_position(fen_stalemate)
    assert resultado["best_move"] is None
    assert "Empate por afogamento." in resultado["warnings"]


def test_material_insuficiente_retorna_imediato(fen_insufficient_material, mock_engine):
    mock_engine(FakeStockfishEngine())
    resultado = analyze_position(fen_insufficient_material)
    assert resultado["best_move"] is None
    assert "Material insuficiente." in resultado["warnings"]


# ------------------------------------------------------------
# Analise normal
# ------------------------------------------------------------

def test_analise_simples(fen_start, mock_engine):
    """Engine fake retorna 2 lances; funcao ordena e devolve o melhor."""
    engine = FakeStockfishEngine(top_moves_by_fen={
        fen_start: [
            {"Move": "e2e4", "Centipawn": 30, "Mate": None},
            {"Move": "d2d4", "Centipawn": 20, "Mate": None},
        ],
    })
    mock_engine(engine)

    resultado = analyze_position(fen_start)

    assert resultado["best_move"] == "e2e4"
    assert resultado["evaluation"]["type"] == "cp"
    assert resultado["evaluation"]["value"] == 30
    assert len(resultado["lines"]) == 2
    assert resultado["warnings"] == []


def test_analise_com_mate(fen_start, mock_engine):
    """Se o melhor lance da mate, evaluation vira {'type':'mate'}."""
    engine = FakeStockfishEngine(top_moves_by_fen={
        fen_start: [
            {"Move": "d1h5", "Centipawn": None, "Mate": 3},
        ],
    })
    mock_engine(engine)

    resultado = analyze_position(fen_start)
    assert resultado["evaluation"]["type"] == "mate"
    assert resultado["evaluation"]["value"] == 3


def test_fen_invalido_retorna_warning(fen_invalid, mock_engine):
    """FEN invalido e capturado pelo except e retorna estrutura com warning."""
    mock_engine(FakeStockfishEngine())
    resultado = analyze_position(fen_invalid)
    # best_move None, warnings com a excecao
    assert resultado["best_move"] is None
    assert len(resultado["warnings"]) >= 1


def test_engine_sem_lances_retorna_vazio(fen_start, mock_engine):
    """Engine retorna lista vazia — funcao sinaliza 'Nenhum lance legal'."""
    engine = FakeStockfishEngine(top_moves_by_fen={fen_start: []})
    mock_engine(engine)

    resultado = analyze_position(fen_start)
    assert resultado["best_move"] is None
    assert "Nenhum lance legal." in resultado["warnings"]
