from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.recommendation_service import get_recommendation, get_all_recommendations

router = APIRouter(prefix="", tags=["recommendations"])

@router.get("/recommendations")
async def list_recommendations(db: AsyncSession = Depends(get_db)):
    return await get_all_recommendations(db)

@router.get("/recommendations/{routeId}")
async def get_route_recommendation(routeId: str, db: AsyncSession = Depends(get_db)):
    return await get_recommendation(db, routeId)

@router.get("/reroute/active")
async def get_active_reroute():
    return {"routeId": "route-basra-jamnagar"}
