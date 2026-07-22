from fastapi import APIRouter, Depends, Body
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.assistant_service import answer_query
from app.services.risk_service import get_all_risk_scores
from app.services.alert_service import get_alerts
from app.services.vessel_service import get_vessels

router = APIRouter(prefix="", tags=["assistant"])

@router.post("/assistant/query")
async def ask_assistant(
    query: str = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
):
    risk_scores = await get_all_risk_scores(db)
    alerts = await get_alerts(db)
    vessels = await get_vessels(db)
    snapshot = {
        "risk_scores": risk_scores,
        "alerts": alerts,
        "vessels": vessels[:5],
    }
    return await answer_query(query, snapshot)
