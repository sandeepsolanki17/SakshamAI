from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.refinery_service import get_spr

router = APIRouter(prefix="", tags=["spr"])

@router.get("/spr")
async def get_spr_reserve(db: AsyncSession = Depends(get_db)):
    return await get_spr(db)
