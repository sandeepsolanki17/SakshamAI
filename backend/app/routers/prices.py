from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.price_service import get_prices

router = APIRouter(prefix="", tags=["prices"])

@router.get("/prices")
async def list_prices(db: AsyncSession = Depends(get_db)):
    return await get_prices(db)
