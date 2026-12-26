from typing import Annotated, List, Literal, Optional

from pydantic import BaseModel, Field

from config.settings import DEFAULT_DIFFICULTY

START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
MAX_PLIES = 600  # bem acima de qualquer partida real

Fen = Annotated[str, Field(max_length=100)]
Uci = Annotated[str, Field(pattern=r"^[a-h][1-8][a-h][1-8][qrbn]?$")]


class PositionRequest(BaseModel):
    fen: Fen = START_FEN
    history: Optional[Annotated[List[Fen], Field(max_length=MAX_PLIES)]] = None


class PlayRequest(BaseModel):
    fen: Fen = START_FEN
    difficulty: int = DEFAULT_DIFFICULTY
    history: Optional[Annotated[List[dict], Field(max_length=MAX_PLIES)]] = None


class CoachEvaluation(BaseModel):
    type: Literal["cp", "mate"]
    value: int = 0


class CoachRequest(BaseModel):
    fen: Fen
    move: Uci
    evaluation: Optional[CoachEvaluation] = None


class ReviewRequest(BaseModel):
    history: Annotated[List[dict], Field(max_length=MAX_PLIES)]
    player_color: Literal["w", "b"] = "w"
    resigned: bool = False  # o jogador desistiu
