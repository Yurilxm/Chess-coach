from fastapi import APIRouter
from models.requests import CoachRequest
from models.responses import CoachResponse
from config.settings import COACH_REQUESTS_PER_MINUTE
from services.rate_limit import RateLimiter
from services.coach_service import get_coach_explanation

router = APIRouter()
limiter = RateLimiter(COACH_REQUESTS_PER_MINUTE)


@router.post("/coach", response_model=CoachResponse)
def coach(request: CoachRequest):
    if not request.fen or not request.move:
        return {"explanation": "Posição ou lance inválido.", "loading": False}
    if not limiter.allow():
        return {"explanation": "Muitos pedidos ao coach em pouco tempo. Aguarde um minuto e tente de novo.", "loading": False}
    evaluation = request.evaluation.model_dump() if request.evaluation else None
    explanation = get_coach_explanation(request.fen, request.move, evaluation)
    return {"explanation": explanation or "Não foi possível gerar a explicação.", "loading": False}