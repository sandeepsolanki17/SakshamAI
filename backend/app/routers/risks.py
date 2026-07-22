from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.risk_service import get_all_risk_scores, get_corridor_risks, get_heatmap

router = APIRouter(prefix="", tags=["risks"])

@router.get("/risk-scores")
async def list_risk_scores(db: AsyncSession = Depends(get_db)):
    return await get_all_risk_scores(db)

@router.get("/risk-scores/{routeId}")
async def get_risk_score_for_route(routeId: str, db: AsyncSession = Depends(get_db)):
    scores = await get_all_risk_scores(db)
    for s in scores:
        if s["routeId"] == routeId:
            return s
    raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Risk score not found for route")

@router.get("/corridor-risks")
async def list_corridor_risks(db: AsyncSession = Depends(get_db)):
    return await get_corridor_risks(db)

from pydantic import BaseModel

class BlockadeRequest(BaseModel):
    blocked: bool

@router.post("/corridor-risks/{corridorId}/toggle")
async def toggle_corridor_blockade(corridorId: str, req: BlockadeRequest, db: AsyncSession = Depends(get_db)):
    from app.services.risk_service import SIMULATED_BLOCKADES
    if req.blocked:
        SIMULATED_BLOCKADES.add(corridorId)
    else:
        SIMULATED_BLOCKADES.discard(corridorId)
    return await get_corridor_risks(db)

@router.get("/heatmap")
async def get_risk_heatmap(
    range: str = Query("24h", regex="^(24h|7d|30d)$"),
    db: AsyncSession = Depends(get_db),
):
    return await get_heatmap(db, time_range=range)
