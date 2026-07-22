import logging
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.clients.eia import fetch_eia_prices
from app.scheduler.poll import with_retry
from app.db.cache import get_last_good, upsert_cache
from app.db.models import PricePointModel

logger = logging.getLogger("sakshamai.prices")

async def get_prices(db: AsyncSession) -> List[Dict[str, Any]]:
    """
    Get price points: tries live fetch with retry, writes through to DB/cache.
    On failure, reads last-good cached dataset with degraded: True.
    """
    try:
        async def attempt():
            return await fetch_eia_prices()

        fresh = await with_retry(attempt, attempts=3, base_delay=1.5)
        # Upsert into DB and Cache
        for p in fresh:
            row = PricePointModel(t=p["t"], brent=p["brent"], wti=p["wti"], dubai=p["dubai"])
            await db.merge(row)
        await db.commit()

        await upsert_cache(db, "prices", fresh, degraded=False)
        return fresh
    except Exception as exc:
        logger.warning("EIA fetch failed, serving cache fallback: %s", exc)
        cached = await get_last_good(db, "prices")
        if cached is not None:
            return cached["payload"]

        # If DB contains historical price rows
        result = await db.execute(select(PricePointModel).order_by(PricePointModel.t.asc()))
        rows = result.scalars().all()
        if rows:
            return [{"t": r.t, "brent": r.brent, "wti": r.wti, "dubai": r.dubai} for r in rows]

        raise exc
