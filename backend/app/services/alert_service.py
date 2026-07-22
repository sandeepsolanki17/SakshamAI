from datetime import datetime, timezone
from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.db.models import AlertEventModel

def utc_now():
    return datetime.now(timezone.utc)

async def get_alerts(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(AlertEventModel).order_by(AlertEventModel.created_at.desc()))
    rows = result.scalars().all()
    if not rows:
        return [
            {
                "id": "al-seed-1",
                "severity": "critical",
                "title": "Hormuz risk escalated to Critical",
                "body": "Fused hazard score crossed into critical band following vessel loiter cluster.",
                "corridorId": "hormuz",
                "routeId": "route-basra-jamnagar",
                "fromTier": "significant_disruption",
                "toTier": "critical_crisis",
                "createdAt": utc_now().isoformat(),
                "read": False,
                "acknowledged": False,
                "resolved": False,
                "facility": "Strait of Hormuz",
                "recommendedAction": "Initiate reroute planning via Fujairah offshore terminal.",
                "assignedTeam": "Logistics Operations",
            },
            {
                "id": "al-seed-2",
                "severity": "warning",
                "title": "Red Sea friction rising",
                "body": "News Intelligence Agent flagged elevated geopolitical tokens on Bab-el-Mandeb.",
                "corridorId": "red_sea",
                "routeId": "route-sidi-kerir-vadinar",
                "fromTier": "optimal",
                "toTier": "early_friction",
                "createdAt": utc_now().isoformat(),
                "read": False,
                "acknowledged": False,
                "resolved": False,
                "facility": "Bab-el-Mandeb",
                "recommendedAction": "Monitor AIS speeds across Red Sea transit corridor.",
                "assignedTeam": "Supply Chain Analytics",
            },
        ]

    return [
        {
            "id": r.id,
            "severity": r.severity,
            "title": r.title,
            "body": r.body,
            "corridorId": r.corridor_id,
            "routeId": r.route_id,
            "fromTier": r.from_tier,
            "toTier": r.to_tier,
            "createdAt": r.created_at.isoformat() if r.created_at else "",
            "degraded": r.degraded,
            "read": r.read,
            "acknowledged": r.acknowledged,
            "resolved": r.resolved,
            "facility": r.facility,
            "recommendedAction": r.recommended_action,
            "assignedTeam": r.assigned_team,
        }
        for r in rows
    ]

async def acknowledge_alert(db: AsyncSession, alert_id: str) -> None:
    await db.execute(
        update(AlertEventModel).where(AlertEventModel.id == alert_id).values(acknowledged=True, read=True)
    )
    await db.commit()

async def resolve_alert(db: AsyncSession, alert_id: str) -> None:
    await db.execute(
        update(AlertEventModel).where(AlertEventModel.id == alert_id).values(resolved=True, read=True)
    )
    await db.commit()
