from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import get_db
from app.services.alert_service import get_alerts, acknowledge_alert, resolve_alert

router = APIRouter(prefix="", tags=["alerts"])

@router.get("/alerts")
async def list_alerts(db: AsyncSession = Depends(get_db)):
    return await get_alerts(db)

@router.post("/alerts/{id}/ack", status_code=status.HTTP_204_NO_CONTENT)
async def ack_alert(id: str, db: AsyncSession = Depends(get_db)):
    await acknowledge_alert(db, id)

@router.post("/alerts/{id}/resolve", status_code=status.HTTP_204_NO_CONTENT)
async def resolve_alert_event(id: str, db: AsyncSession = Depends(get_db)):
    await resolve_alert(db, id)
