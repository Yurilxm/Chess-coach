
"""
Teste de integracao REAL com o binario do Stockfish.

Este teste so roda se o binario existir no caminho configurado.
Caso contrario, e pulado automaticamente (skip).

Nao usa mock nenhum. Chama o Stockfish de verdade.
"""

import os
import pytest

from config.settings import STOCKFISH_PATH
from services import stockfish_service
from services.stockfish_service import analyze_position, engine_analysis


pytestmark = pytest.mark.skipif(
    not os.path.exists(STOCKFISH_PATH),
    reason=f"Stockfish nao encontrado em {STOCKFISH_PATH}",
)


def test_analise_real_posicao_inicial(fen_start):
    """Analise real da posicao inicial. Deve retornar um lance plausivel."""
    resultado = analyze_position(fen_start, depth=8, multi_pv=2)

    assert resultado["best_move"] is not None
    assert len(resultado["best_move"]) >= 4
    assert resultado["evaluation"]["type"] in ("cp", "mate")
    assert len(resultado["lines"]) >= 1


def test_analise_real_xeque_mate(fen_checkmate):
    """Mate: funcao retorna antecipadamente, sem chamar engine."""
    resultado = analyze_position(fen_checkmate)
    assert resultado["best_move"] is None
    assert "Xeque-mate!" in resultado["warnings"]


def test_engine_analysis_avalia_do_lado_das_brancas():
    # Pretas jogam e estao com dama a mais: avaliacao negativa
    top = engine_analysis("3qk3/8/8/8/8/8/8/4K3 b - - 0 1", depth=8, multi_pv=2)
    assert (top[0]["Mate"] or top[0]["Centipawn"]) < 0
    assert len(top) == 2


def test_engine_volta_depois_de_cair():
    engine_analysis("4k3/8/8/8/8/8/8/4K2R w K - 0 1", depth=4, multi_pv=1)
    stockfish_service._call(stockfish_service._engine.quit(), timeout=5)  # processo morto
    assert engine_analysis("4k3/8/8/8/8/8/8/4K2R w K - 0 1", depth=4, multi_pv=1)


def test_fen_invalido():
    assert engine_analysis("lixo") is None
    assert engine_analysis("8/8/8/8/8/8/8/8 w - - 0 1") is None
