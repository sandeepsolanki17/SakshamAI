import json
import logging
from typing import Dict, Any, List
from sqlalchemy.ext.asyncio import AsyncSession
from app.prompts.news_scoring import SYSTEM_PROMPT, build_user_prompt
from app.clients.gemini import call_gemini
from app.clients.gdelt import fetch_gdelt_headlines
from app.scheduler.poll import with_retry
from app.db.cache import get_last_good, upsert_cache

logger = logging.getLogger("sakshamai.news_scoring")

def _validate(raw: str) -> Dict[str, Any]:
    # Strip markdown code blocks if model added them
    clean = raw.strip()
    if clean.startswith("```"):
        clean = clean.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
    data = json.loads(clean)
    score = data.get("score")
    if not isinstance(score, int) or not (0 <= score <= 100):
        raise ValueError(f"score out of range: {score!r}")
    if data.get("confidence") not in ("low", "medium", "high"):
        raise ValueError("bad confidence value")
    if not data.get("rationale") or len(data["rationale"]) > 200:
        raise ValueError("missing or oversized rationale")
    return data

async def score_corridor_news(
    db: AsyncSession, corridor: str, headlines: List[str] = None
) -> Dict[str, Any]:
    cache_key = f"news_score:{corridor}"
    if headlines is None:
        headlines = await fetch_gdelt_headlines(corridor)

    try:
        async def attempt():
            raw = await call_gemini(
                SYSTEM_PROMPT, build_user_prompt(corridor, headlines), timeout=6.0, temperature=0.1
            )
            return _validate(raw)

        result = await with_retry(attempt, attempts=2, base_delay=1.0)
        out = {**result, "degraded": False}
        await upsert_cache(db, cache_key, out, degraded=False)
        return out
    except Exception as exc:
        logger.warning("news scoring failed for %s: %s", corridor, exc)
        cached = await get_last_good(db, cache_key)
        if cached:
            return {**cached["payload"], "degraded": True}
        # Neutral score fallback matching Section 8 of Resilience Addendum
        return {
            "score": 50,
            "rationale": "News signal unavailable",
            "confidence": "low",
            "degraded": True,
        }
