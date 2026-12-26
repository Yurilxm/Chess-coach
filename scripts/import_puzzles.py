"""Gera o catalogo de puzzles da Academia a partir do banco aberto do Lichess.

O banco (CC0) nao fica no repositorio. Para atualizar o catalogo:

    curl -o puzzles.csv.zst https://database.lichess.org/lichess_db_puzzle.csv.zst
    pip install zstandard python-chess
    python scripts/import_puzzles.py puzzles.csv.zst

Saida: frontend/src/data/puzzles/<tema>.json + index.json. Cada puzzle fica em
um unico arquivo (o do tema mais especifico), no formato compacto
[id, fen, "lances uci", rating, "temas"], sendo o primeiro lance o do adversario.
"""

import argparse
import csv
import heapq
import io
import json
from collections import Counter
from pathlib import Path

import chess

OUT_DIR = Path(__file__).resolve().parent.parent / "frontend" / "src" / "data" / "puzzles"

MIN_RATING, MAX_RATING, BAND = 400, 2400, 200
MIN_POPULARITY = 85   # -100 a 100
MIN_PLAYS = 300
MAX_DEVIATION = 95    # rating ainda instavel acima disso

# Do mais raro/especifico para o mais comum: um puzzle com varios temas entra
# no primeiro desta lista em que ainda houver vaga.
THEMES = [
    "enPassant", "underPromotion", "smotheredMate", "doubleCheck", "zugzwang",
    "interference", "xRayAttack", "intermezzo", "capturingDefender",
    "knightEndgame", "queenEndgame", "bishopEndgame", "pawnEndgame",
    "trappedPiece", "attraction", "deflection", "skewer", "clearance",
    "quietMove", "defensiveMove", "discoveredAttack", "promotion",
    "backRankMate", "hangingPiece", "pin", "rookEndgame", "exposedKing",
    "kingsideAttack", "mateIn3", "sacrifice", "fork", "mateIn2", "mateIn1",
]


def band_of(rating):
    return (rating - MIN_RATING) // BAND


def read_rows(path):
    import zstandard
    with open(path, "rb") as raw:
        stream = zstandard.ZstdDecompressor().stream_reader(raw, read_across_frames=True)
        yield from csv.reader(io.TextIOWrapper(stream, encoding="utf-8", newline=""))


def candidates(rows, keep):
    """Melhores puzzles por (tema, faixa), pelos mais bem avaliados."""
    wanted = set(THEMES)
    heaps = {}
    header = next(rows)
    assert header[:8] == ["PuzzleId", "FEN", "Moves", "Rating", "RatingDeviation",
                          "Popularity", "NbPlays", "Themes"], header
    for row in rows:
        if len(row) < 8:
            raise SystemExit(f"Linha incompleta ({row[:1]}): o download do banco terminou?")
        rating = int(row[3])
        if not MIN_RATING <= rating < MAX_RATING:
            continue
        popularity, plays = int(row[5]), int(row[6])
        if popularity < MIN_POPULARITY or plays < MIN_PLAYS or int(row[4]) > MAX_DEVIATION:
            continue
        item = (popularity, plays, row[0], row[1], row[2], rating, row[7])
        for theme in wanted.intersection(row[7].split()):
            heap = heaps.setdefault((theme, band_of(rating)), [])
            if len(heap) < keep:
                heapq.heappush(heap, item)
            elif item > heap[0]:
                heapq.heapreplace(heap, item)
    return heaps


def is_valid(fen, moves, themes):
    """Todos os lances legais, termina com o jogador, e mate e mesmo mate."""
    board = chess.Board(fen)
    if not board.is_valid() or len(moves) % 2:
        return False
    try:
        for uci in moves:
            board.push_uci(uci)
    except ValueError:
        return False
    return board.is_checkmate() or not any(t.startswith("mateIn") for t in themes)


def select(heaps, per_band):
    used, catalog = set(), {theme: [] for theme in THEMES}
    for theme in THEMES:
        for band in range((MAX_RATING - MIN_RATING) // BAND):
            picked = 0
            for item in sorted(heaps.get((theme, band), []), reverse=True):
                if picked == per_band:
                    break
                _, _, pid, fen, moves, rating, themes = item
                if pid in used or not is_valid(fen, moves.split(), themes.split()):
                    continue
                used.add(pid)
                catalog[theme].append([pid, fen, moves, rating, themes])
                picked += 1
        catalog[theme].sort(key=lambda p: p[3])
    return catalog


def write(catalog):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    index = {"source": "https://database.lichess.org/#puzzles", "license": "CC0-1.0", "themes": {}}
    for theme, puzzles in catalog.items():
        rows = ",\n".join(json.dumps(p, separators=(",", ":")) for p in puzzles)
        (OUT_DIR / f"{theme}.json").write_text(f"[\n{rows}\n]\n", encoding="utf-8", newline="\n")
        bands = Counter(MIN_RATING + band_of(p[3]) * BAND for p in puzzles)
        index["themes"][theme] = {"count": len(puzzles), "bands": dict(sorted(bands.items()))}
    index["total"] = sum(t["count"] for t in index["themes"].values())
    (OUT_DIR / "index.json").write_text(json.dumps(index, indent=2) + "\n", encoding="utf-8", newline="\n")
    return index


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("database", help="lichess_db_puzzle.csv.zst")
    parser.add_argument("--per-band", type=int, default=20, help="puzzles por tema e faixa de rating")
    args = parser.parse_args()
    # Folga para os que ja entraram por outro tema
    heaps = candidates(read_rows(args.database), keep=args.per_band * 6)
    index = write(select(heaps, args.per_band))
    print(f"{index['total']} puzzles em {len(index['themes'])} temas")
    for theme, info in index["themes"].items():
        print(f"  {theme:18} {info['count']}")


if __name__ == "__main__":
    main()
