from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.database import get_db
from app.db.models import RouteModel, CorridorModel
from app.db.seed import ROUTES_SEED, CORRIDORS_SEED

router = APIRouter(prefix="", tags=["routes"])

@router.get("/routes")
async def list_routes(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(RouteModel))
    rows = result.scalars().all()
    if not rows:
        return ROUTES_SEED
    return [
        {
            "id": r.id,
            "label": r.label,
            "origin": r.origin,
            "destination": r.destination,
            "corridorId": r.corridor_id,
            "kind": r.kind,
            "path": r.path,
        }
        for r in rows
    ]

@router.get("/corridors")
async def list_corridors(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(CorridorModel))
    rows = result.scalars().all()
    if not rows:
        return CORRIDORS_SEED
    return [
        {
            "id": c.id,
            "name": c.name,
            "chokepoint": c.chokepoint,
            "lat": c.lat,
            "lon": c.lon,
            "boundary": c.boundary,
        }
        for r in [rows]
        for c in r
    ]
