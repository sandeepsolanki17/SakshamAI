from datetime import datetime, timezone
from typing import Any, Optional, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.models import CacheStoreModel

def utc_now():
    return datetime.now(timezone.utc)

async def get_last_good(db: AsyncSession, key: str) -> Optional[Dict[str, Any]]:
    """
    Retrieve the last-good cached entry for a key.
    Returns dict with 'payload', 'fetched_at', 'degraded'.
    """
    result = await db.execute(select(CacheStoreModel).where(CacheStoreModel.key == key))
    row = result.scalar_one_or_none()
    if row is None:
        return None
    return {
        "payload": row.payload,
        "fetched_at": row.fetched_at,
        "degraded": row.degraded,
    }

async def upsert_cache(
    db: AsyncSession, key: str, payload: Any, degraded: bool = False
) -> None:
    """
    Cache-write-through: Insert or update cache entry.
    """
    result = await db.execute(select(CacheStoreModel).where(CacheStoreModel.key == key))
    row = result.scalar_one_or_none()
    now = utc_now()
    if row is None:
        row = CacheStoreModel(
            key=key,
            payload=payload,
            fetched_at=now,
            degraded=degraded,
        )
        db.add(row)
    else:
        row.payload = payload
        row.fetched_at = now
        row.degraded = degraded
    await db.commit()
