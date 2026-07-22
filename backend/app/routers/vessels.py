from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Dict, Any
from app.core.database import get_db
from app.services.vessel_service import get_vessels, get_vessel, get_vessel_intel

router = APIRouter(prefix="", tags=["vessels"])

@router.get("/vessels")
async def list_vessels(db: AsyncSession = Depends(get_db)):
    return await get_vessels(db)

@router.get("/vessels/{id}")
async def get_vessel_detail(id: str, db: AsyncSession = Depends(get_db)):
    vessel = await get_vessel(db, id)
    if not vessel:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vessel not found")
    return vessel

@router.get("/vessels/{id}/intel")
async def get_vessel_intel_detail(id: str, db: AsyncSession = Depends(get_db)):
    intel = await get_vessel_intel(db, id)
    if not intel:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Vessel intel not found")
    return intel
