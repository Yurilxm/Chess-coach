"""Livro de aberturas do bot.

Cada linha tem peso e nivel minimo. O proximo lance e sorteado entre TODAS as
linhas que ainda batem com a partida, para o bot nao responder sempre igual.
"""

import random

import chess

from config.settings import DEFAULT_DIFFICULTY, DIFFICULTY_LEVELS

# nome, nivel minimo, peso, lances
_LINES = [
    ("Italiana (Giuoco Piano)", 1, 30, "e2e4 e7e5 g1f3 b8c6 f1c4 f8c5 c2c3 g8f6 d2d3 d7d6 e1g1 e8g8"),
    ("Dois Cavalos", 1, 20, "e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8e7 e1g1 e8g8"),
    ("Quatro Cavalos", 1, 15, "e2e4 e7e5 g1f3 b8c6 b1c3 g8f6 f1b5 f8b4 e1g1 e8g8"),
    ("Escocesa", 2, 12, "e2e4 e7e5 g1f3 b8c6 d2d4 e5d4 f3d4 g8f6 d4c6 b7c6"),
    ("Viena", 2, 8, "e2e4 e7e5 b1c3 g8f6 f2f4 d7d5 f4e5 f6e4 g1f3"),
    ("Petroff", 3, 8, "e2e4 e7e5 g1f3 g8f6 f3e5 d7d6 e5f3 f6e4 d2d4 d6d5"),
    ("Philidor", 1, 6, "e2e4 e7e5 g1f3 d7d6 d2d4 g8f6 b1c3 b8d7"),
    ("Ruy Lopez (Morphy)", 3, 22, "e2e4 e7e5 g1f3 b8c6 f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8"),
    ("Ruy Lopez (Berlim)", 5, 8, "e2e4 e7e5 g1f3 b8c6 f1b5 g8f6 e1g1 f6e4 d2d4 e4d6 b5c6 d7c6"),
    ("Siciliana Najdorf", 3, 16, "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6 c1e3 e7e5"),
    ("Siciliana Dragao", 4, 8, "e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 g7g6 c1e3 f8g7"),
    ("Siciliana Classica", 3, 10, "e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 d7d6"),
    ("Siciliana Taimanov", 4, 8, "e2e4 c7c5 g1f3 e7e6 d2d4 c5d4 f3d4 b8c6 b1c3 d8c7"),
    ("Siciliana Alapin", 3, 6, "e2e4 c7c5 c2c3 d7d5 e4d5 d8d5 d2d4 g8f6 g1f3 e7e6"),
    ("Francesa Classica", 2, 10, "e2e4 e7e6 d2d4 d7d5 b1c3 g8f6 c1g5 f8e7 e4e5 f6d7"),
    ("Francesa do Avanco", 2, 8, "e2e4 e7e6 d2d4 d7d5 e4e5 c7c5 c2c3 b8c6 g1f3 d8b6"),
    ("Caro-Kann Classica", 2, 10, "e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5 e4g3 f5g6"),
    ("Caro-Kann do Avanco", 3, 6, "e2e4 c7c6 d2d4 d7d5 e4e5 c8f5 g1f3 e7e6 f1e2 c6c5"),
    ("Escandinava", 1, 8, "e2e4 d7d5 e4d5 d8d5 b1c3 d5a5 d2d4 g8f6 g1f3 c7c6"),
    ("Pirc", 4, 5, "e2e4 d7d6 d2d4 g8f6 b1c3 g7g6 g1f3 f8g7 f1e2 e8g8"),
    ("Gambito da Dama Recusado", 2, 18, "d2d4 d7d5 c2c4 e7e6 b1c3 g8f6 c1g5 f8e7 e2e3 e8g8 g1f3"),
    ("Gambito da Dama Aceito", 2, 8, "d2d4 d7d5 c2c4 d5c4 g1f3 g8f6 e2e3 e7e6 f1c4 c7c5"),
    ("Eslava", 3, 12, "d2d4 d7d5 c2c4 c7c6 g1f3 g8f6 b1c3 d5c4 a2a4 c8f5"),
    ("Londres", 1, 14, "d2d4 d7d5 c1f4 g8f6 e2e3 e7e6 g1f3 f8d6 f4g3 e8g8"),
    ("Londres contra Cf6", 1, 8, "d2d4 g8f6 c1f4 e7e6 e2e3 d7d5 g1f3 f8d6"),
    ("Colle", 1, 8, "d2d4 d7d5 g1f3 g8f6 e2e3 e7e6 f1d3 c7c5 c2c3 b8c6"),
    ("India do Rei", 3, 12, "d2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6 g1f3 e8g8 f1e2 e7e5"),
    ("Nimzo-India", 4, 10, "d2d4 g8f6 c2c4 e7e6 b1c3 f8b4 e2e3 e8g8 f1d3 d7d5"),
    ("India da Dama", 4, 8, "d2d4 g8f6 c2c4 e7e6 g1f3 b7b6 g2g3 c8b7 f1g2 f8e7"),
    ("Grunfeld", 5, 6, "d2d4 g8f6 c2c4 g7g6 b1c3 d7d5 c4d5 f6d5 e2e4 d5c3 b2c3 f8g7"),
    ("Holandesa", 4, 4, "d2d4 f7f5 g2g3 g8f6 f1g2 e7e6 g1f3 f8e7 e1g1 e8g8"),
    ("Inglesa", 3, 8, "c2c4 e7e5 b1c3 g8f6 g1f3 b8c6 g2g3 d7d5 c4d5 f6d5"),
    ("Inglesa Simetrica", 4, 5, "c2c4 c7c5 g1f3 g8f6 b1c3 b8c6 g2g3 g7g6"),
    ("Reti", 4, 6, "g1f3 d7d5 g2g3 g8f6 f1g2 e7e6 e1g1 f8e7"),
]

OPENING_LINES = [
    {"name": name, "level": level, "weight": weight, "moves": moves.split()}
    for name, level, weight, moves in _LINES
]


def _history_to_uci(history):
    return [
        m["from"] + m["to"] + (m.get("promotion") or "")
        for m in history or []
        if m.get("from") and m.get("to")
    ]


def get_opening_moves(fen: str, difficulty: int, history: list = None):
    """Proximo lance de abertura (UCI), ou None quando o livro acabou."""
    config = DIFFICULTY_LEVELS.get(difficulty, DIFFICULTY_LEVELS[DEFAULT_DIFFICULTY])
    played = _history_to_uci(history)
    if len(played) >= config["book"]:
        return None
    # Sem historico so existe livro na posicao inicial (FEN importado nao vale)
    if not played and fen.split(" ")[:4] != chess.STARTING_FEN.split(" ")[:4]:
        return None

    weights = {}
    for line in OPENING_LINES:
        moves = line["moves"]
        if line["level"] <= difficulty and len(moves) > len(played) and moves[:len(played)] == played:
            weights[moves[len(played)]] = weights.get(moves[len(played)], 0) + line["weight"]
    if not weights:
        return None
    return random.choices(list(weights), weights=list(weights.values()), k=1)[0]
