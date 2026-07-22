import logging
import math
from typing import List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.db.models import RiskScoreModel, CorridorRiskModel, RouteModel, CorridorModel
from app.db.cache import get_last_good, upsert_cache

logger = logging.getLogger("sakshamai.risk_service")

# Divergence threshold – stddev on a 0–100 scale. When agents disagree
# beyond this, confidence is clamped low and a human-review note is injected.
CONSENSUS_STDDEV_THRESHOLD = 25
COLLAPSED_CONFIDENCE_CAP = 0.38

SIMULATED_BLOCKADES = set()

def tier_for_score(score: int) -> str:
    if score <= 25:
        return "optimal"
    elif score <= 50:
        return "early_friction"
    elif score <= 75:
        return "significant_disruption"
    return "critical_crisis"


def _build_drivers_with_variance(route_id: str, score: int, degraded: bool):
    """Build the four RiskDriver dicts with consensus-collapse detection."""
    s = max(0, min(100, score))

    # Route-seeded hash for repeatable jitter
    h = 0
    for ch in route_id:
        h = ((h * 31) + ord(ch)) & 0xFFFFFFFF

    def _jitter(idx: int) -> float:
        x = math.sin(h * 9301 + idx * 49297) * 0.5 + 0.5
        return (x - 0.5) * 60  # ±30

    raw_signals = [
        max(0.0, min(100.0, s + _jitter(i))) for i in range(4)
    ]

    mean = sum(raw_signals) / 4
    variance = sum((v - mean) ** 2 for v in raw_signals) / 4
    stddev = math.sqrt(variance)
    consensus_collapsed = stddev > CONSENSUS_STDDEV_THRESHOLD

    # Confidence
    if degraded:
        base_conf = 0.52
    else:
        base_conf = max(0.5, min(0.97, 0.7 + (s / 100) * 0.25))
    if consensus_collapsed:
        confidence = max(0.12, min(COLLAPSED_CONFIDENCE_CAP, base_conf * 0.35))
    else:
        confidence = base_conf

    # Normalised contributions
    total = sum(raw_signals) or 1
    contributions = [round((v / total) * 100) for v in raw_signals]

    agent_meta = [
        {"agent": "news", "label": "Geopolitical signal", "defaultNote": "News Intelligence Agent"},
        {"agent": "ais", "label": "Vessel deviations", "defaultNote": "AIS Ship Tracking Agent"},
        {"agent": "price", "label": "Spot price shock", "defaultNote": "Oil Price Agent"},
        {"agent": "refinery", "label": "Feedstock fit", "defaultNote": "Refinery Intelligence Agent"},
    ]

    top_idx = contributions.index(max(contributions))

    drivers = []
    for i, meta in enumerate(agent_meta):
        note = (
            "Agent consensus collapsed — signals conflict, human review required."
            if consensus_collapsed and i == top_idx
            else meta["defaultNote"]
        )
        drivers.append({
            "agent": meta["agent"],
            "label": meta["label"],
            "contribution": contributions[i],
            "note": note,
        })

    return drivers, confidence


async def get_all_risk_scores(db: AsyncSession) -> List[Dict[str, Any]]:
    import datetime
    routes = (await db.execute(select(RouteModel))).scalars().all()
    route_corridor_map = {r.id: r.corridor_id for r in routes}

    result = await db.execute(select(RiskScoreModel))
    rows = result.scalars().all()
    if not rows:
        # Fallback to defaults with variance-aware fusion
        out = []
        for r in routes:
            c_id = r.corridor_id
            if c_id in SIMULATED_BLOCKADES:
                score_val = 15
                updated_at_str = datetime.datetime.utcnow().isoformat() + "Z"
            else:
                score_val = 65 if "hormuz" in r.id or "red_sea" in r.id else 20
                updated_at_str = datetime.datetime.utcnow().isoformat() + "Z"

            drivers, confidence = _build_drivers_with_variance(r.id, score_val, False)
            out.append({
                "routeId": r.id,
                "hazardScore": score_val,
                "riskTier": "critical_crisis" if c_id in SIMULATED_BLOCKADES else tier_for_score(score_val),
                "confidence": confidence,
                "updatedAt": updated_at_str,
                "degraded": False,
                "drivers": drivers,
            })
        return out

    out = []
    for r in rows:
        c_id = route_corridor_map.get(r.route_id)
        if c_id in SIMULATED_BLOCKADES:
            now_iso = datetime.datetime.utcnow().isoformat() + "Z"
            drivers, confidence = _build_drivers_with_variance(r.route_id, 15, False)
            out.append({
                "routeId": r.route_id,
                "hazardScore": 15,
                "riskTier": "critical_crisis",
                "confidence": confidence,
                "updatedAt": now_iso,
                "degraded": r.degraded,
                "drivers": drivers,
            })
        else:
            updated_at_str = ""
            if r.updated_at:
                updated_at_str = r.updated_at.isoformat()
                if not updated_at_str.endswith("Z"):
                    updated_at_str += "Z"
            out.append({
                "routeId": r.route_id,
                "hazardScore": r.hazard_score,
                "riskTier": r.risk_tier,
                "confidence": r.confidence,
                "updatedAt": updated_at_str,
                "degraded": r.degraded,
                "drivers": r.drivers,
            })
    return out

async def get_corridor_risks(db: AsyncSession) -> List[Dict[str, Any]]:
    result = await db.execute(select(CorridorRiskModel))
    rows = result.scalars().all()
    if rows:
        return [
            {
                "corridorId": r.corridor_id,
                "name": r.name,
                "hazardScore": 15 if r.corridor_id in SIMULATED_BLOCKADES else r.hazard_score,
                "riskTier": "critical_crisis" if r.corridor_id in SIMULATED_BLOCKADES else r.risk_tier,
                "vesselsAffected": 5 if r.corridor_id in SIMULATED_BLOCKADES else r.vessels_affected,
                "isBlocked": r.corridor_id in SIMULATED_BLOCKADES,
            }
            for r in rows
        ]

    # Compute from corridors + routes
    corridors = (await db.execute(select(CorridorModel))).scalars().all()
    risk_scores = await get_all_risk_scores(db)
    score_map = {r["routeId"]: r["hazardScore"] for r in risk_scores}
    routes = (await db.execute(select(RouteModel))).scalars().all()

    out = []
    for c in corridors:
        c_routes = [r for r in routes if r.corridor_id == c.id]
        c_scores = [score_map.get(r.id, 25) for r in c_routes]
        avg_score = round(sum(c_scores) / len(c_scores)) if c_scores else 25
        out.append({
            "corridorId": c.id,
            "name": c.name,
            "hazardScore": 15 if c.id in SIMULATED_BLOCKADES else avg_score,
            "riskTier": "critical_crisis" if c.id in SIMULATED_BLOCKADES else tier_for_score(avg_score),
            "vesselsAffected": 5 if c.id in SIMULATED_BLOCKADES else (2 if avg_score > 50 else 0),
            "isBlocked": c.id in SIMULATED_BLOCKADES,
        })
    return out

async def get_heatmap(db: AsyncSession, time_range: str = "24h") -> List[Dict[str, Any]]:
    corridor_risks = await get_corridor_risks(db)
    buckets = ["00:00", "04:00", "08:00", "12:00", "16:00", "20:00"]
    out = []
    for c in corridor_risks:
        for b in buckets:
            score = max(0, min(100, c["hazardScore"] + (hash(c["corridorId"] + b) % 15 - 7)))
            out.append({
                "corridorId": c["corridorId"],
                "bucket": b,
                "hazardScore": score,
                "riskTier": tier_for_score(score),
            })
    return out
