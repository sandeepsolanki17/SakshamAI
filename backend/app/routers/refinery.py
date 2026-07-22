from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.refinery_service import get_plants, get_crudes, get_delays

router = APIRouter(prefix="", tags=["refinery"])

@router.get("/plants")
async def list_plants(db: AsyncSession = Depends(get_db)):
    return await get_plants(db)

@router.get("/crudes")
async def list_crudes(db: AsyncSession = Depends(get_db)):
    return await get_crudes(db)

@router.get("/delays")
async def list_delays(db: AsyncSession = Depends(get_db)):
    return await get_delays(db)
