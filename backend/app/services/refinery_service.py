from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.models import RefineryPlantModel, CrudeGradeModel, DelayRecordModel, SprReserveModel, CorridorRiskModel

async def get_plants(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(RefineryPlantModel))
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "location": r.location,
            "capacityKbd": r.capacity_kbd,
            "maxSulfurPct": r.max_sulfur_pct,
            "minApiGravity": r.min_api_gravity,
            "maxApiGravity": r.max_api_gravity,
            "bufferDays": r.buffer_days,
        }
        for r in rows
    ]

async def get_crudes(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(CrudeGradeModel))
    rows = result.scalars().all()
    return [
        {
            "id": r.id,
            "name": r.name,
            "source": r.source,
            "sulfurPct": r.sulfur_pct,
            "apiGravity": r.api_gravity,
            "pricePerBbl": r.price_per_bbl,
        }
        for r in rows
    ]

async def get_delays(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(DelayRecordModel))
    rows = result.scalars().all()
    if not rows:
        return [
            {
                "date": "2026-07-20",
                "corridorId": "hormuz",
                "vesselClass": "VLCC",
                "avgDelayHours": 18.5,
                "transits": 12,
            },
            {
                "date": "2026-07-20",
                "corridorId": "red_sea",
                "vesselClass": "Suezmax",
                "avgDelayHours": 32.0,
                "transits": 6,
            },
        ]
    return [
        {
            "date": r.date,
            "corridorId": r.corridor_id,
            "vesselClass": r.vessel_class,
            "avgDelayHours": r.avg_delay_hours,
            "transits": r.transits,
        }
        for r in rows
    ]

async def get_spr(db: AsyncSession) -> Dict[str, Any]:
    # 1. Fetch current hazard score for Strait of Hormuz to calculate recommended drawdown rate
    c_res = await db.execute(select(CorridorRiskModel).where(CorridorRiskModel.corridor_id == "hormuz"))
    hormuz_risk = c_res.scalar_one_or_none()
    hazard_score = hormuz_risk.hazard_score if hormuz_risk else 24

    result = await db.execute(select(SprReserveModel).where(SprReserveModel.id == 1))
    row = result.scalar_one_or_none()
    
    if not row:
        base_volume = 39.2
        base_drawdown = 4.12
    else:
        base_volume = row.volume_mmbbl
        base_drawdown = row.drawdown_per_day if row.drawdown_per_day >= 0.5 else 4.12

    # Scale up drawdown if hazard > 65
    recommended_drawdown = base_drawdown * (1.5 if hazard_score > 65 else 1.0)
    
    # Compute days cover dynamically
    computed_days_cover = round(base_volume / recommended_drawdown, 2)

    return {
        "daysCover": computed_days_cover,
        "targetDays": row.target_days if row else 12,
        "volumeMmbbl": base_volume,
        "drawdownPerDay": recommended_drawdown,
    }
