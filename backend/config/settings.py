import os
import shutil
from dotenv import load_dotenv

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
load_dotenv(os.path.join(BASE_DIR, '..', '.env'))



def _find_stockfish():
    """STOCKFISH_PATH > backend/engine > PATH do sistema."""
    local = os.path.join(BASE_DIR, "engine", "stockfish.exe" if os.name == "nt" else "stockfish")
    return os.getenv("STOCKFISH_PATH") or (local if os.path.exists(local) else shutil.which("stockfish")) or local


STOCKFISH_PATH = _find_stockfish()

# Origens que podem chamar a API pelo navegador, separadas por virgula
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173,http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]

# Pedidos por minuto ao coach: protege a cota do Gemini
COACH_REQUESTS_PER_MINUTE = int(os.getenv("COACH_REQUESTS_PER_MINUTE", "20"))

ANALYSIS_DEPTH = 16
MULTI_PV = 3
DEFAULT_DIFFICULTY = 3

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-flash-latest")

# Niveis do bot. Nome e descricao ficam no frontend (useBotPlayer.js).
#   depth:     quanto o bot enxerga
#   candidates: quantos lances ele compara
#   noise:     desvio (centipawns) na avaliacao de cada lance: e o erro "humano"
#   max_loss:  pior erro que ele aceita cometer, em centipawns
#   mate_seen: chance de ver um mate em 1
#   book:      quantos meios-lances de abertura ele conhece
DIFFICULTY_LEVELS = {
    1: {"depth": 2,  "candidates": 40, "noise": 230, "max_loss": 1000, "mate_seen": 0.4, "book": 2},
    2: {"depth": 3,  "candidates": 40, "noise": 130, "max_loss": 550,  "mate_seen": 0.7, "book": 4},
    3: {"depth": 4,  "candidates": 40, "noise": 75,  "max_loss": 320,  "mate_seen": 0.95, "book": 6},
    4: {"depth": 6,  "candidates": 20, "noise": 42,  "max_loss": 180,  "mate_seen": 1.0, "book": 8},
    5: {"depth": 8,  "candidates": 12, "noise": 24,  "max_loss": 100,  "mate_seen": 1.0, "book": 10},
    6: {"depth": 10, "candidates": 8, "noise": 12,  "max_loss": 50,   "mate_seen": 1.0, "book": 12},
    7: {"depth": 13, "candidates": 5, "noise": 5,   "max_loss": 20,   "mate_seen": 1.0, "book": 16},
    8: {"depth": 18, "candidates": 1, "noise": 0,   "max_loss": 0,    "mate_seen": 1.0, "book": 16},
}
