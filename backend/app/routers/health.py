from fastapi import APIRouter, Depends, Body
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.health_service import get_health_summary, get_pipelines, toggle_pipeline, get_incidents

router = APIRouter(prefix="", tags=["health"])

@router.get("/health")
async def system_health(db: AsyncSession = Depends(get_db)):
    return await get_health_summary(db)

@router.get("/pipelines")
async def list_pipelines(db: AsyncSession = Depends(get_db)):
    return await get_pipelines(db)

@router.post("/pipelines/{id}/toggle")
async def toggle_pipeline_status(
    id: str,
    enabled: bool = Body(..., embed=True),
    db: AsyncSession = Depends(get_db),
):
    return await toggle_pipeline(db, id, enabled)

@router.get("/incidents")
async def list_incidents(db: AsyncSession = Depends(get_db)):
    return await get_incidents(db)
