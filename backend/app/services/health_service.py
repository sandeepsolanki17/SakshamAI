from datetime import datetime, timezone, timedelta
from typing import Dict, Any, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from app.db.models import PipelineStatusModel, IncidentLogModel

def utc_now():
    return datetime.now(timezone.utc)

def iso_minutes_ago(m: int):
    return (utc_now() - timedelta(minutes=m)).isoformat()

async def get_pipelines(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(PipelineStatusModel))
    rows = result.scalars().all()
    if not rows:
        return [
            {"id": "news", "label": "News Intelligence", "enabled": True, "lastPollAt": iso_minutes_ago(1), "throughput": 42.0, "degraded": False},
            {"id": "ais", "label": "AIS Ship Tracking", "enabled": True, "lastPollAt": iso_minutes_ago(1), "throughput": 128.0, "degraded": False},
            {"id": "price", "label": "Oil Price Feed", "enabled": True, "lastPollAt": iso_minutes_ago(2), "throughput": 16.0, "degraded": False},
            {"id": "refinery", "label": "Refinery Intelligence", "enabled": True, "lastPollAt": iso_minutes_ago(4), "throughput": 9.0, "degraded": False},
        ]

    return [
        {
            "id": r.id,
            "label": r.label,
            "enabled": r.enabled,
            "lastPollAt": r.last_poll_at.isoformat() if r.last_poll_at else "",
            "throughput": r.throughput,
            "degraded": r.degraded,
        }
        for r in rows
    ]

async def toggle_pipeline(db: AsyncSession, pipeline_id: str, enabled: bool) -> List[Dict[str, Any]]:
    await db.execute(
        update(PipelineStatusModel).where(PipelineStatusModel.id == pipeline_id).values(enabled=enabled)
    )
    await db.commit()
    return await get_pipelines(db)

async def get_incidents(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(IncidentLogModel).order_by(IncidentLogModel.at.desc()))
    rows = result.scalars().all()
    if not rows:
        return [
            {"id": "inc-1", "level": "info", "source": "coordinator", "message": "Fusion cycle completed in 4.2s", "at": iso_minutes_ago(2)},
            {"id": "inc-2", "level": "warn", "source": "ais", "message": "AIS gap detected for 2 vessels in Hormuz", "at": iso_minutes_ago(9)},
            {"id": "inc-3", "level": "info", "source": "price", "message": "Brent spot updated (+1.4%)", "at": iso_minutes_ago(15)},
            {"id": "inc-4", "level": "error", "source": "news", "message": "Source timeout — fell back to cached tokens", "at": iso_minutes_ago(28)},
        ]

    return [
        {
            "id": r.id,
            "level": r.level,
            "source": r.source,
            "message": r.message,
            "at": r.at.isoformat() if r.at else "",
        }
        for r in rows
    ]

async def get_health_summary(db: AsyncSession) -> Dict[str, Any]:
    health_points = [
        {"t": iso_minutes_ago(40 - i * 3), "queryLatencyMs": 120 + (i % 5) * 20, "ingestRate": 45 + (i % 3) * 10, "errorRate": 0.05}
        for i in range(15)
    ]
    pipelines = await get_pipelines(db)
    incidents = await get_incidents(db)
    return {
        "health": health_points,
        "pipelines": pipelines,
        "incidents": incidents,
    }
