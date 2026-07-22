import asyncio
import logging
import random
from datetime import datetime, timezone
from sqlalchemy import select
from app.core.database import AsyncSessionLocal
from app.db.models import (
    RiskScoreModel,
    CorridorRiskModel,
    VesselModel,
    PipelineStatusModel,
    PricePointModel,
    IncidentLogModel,
)
from app.services.risk_service import tier_for_score
from app.services.news_service import score_corridor_news

logger = logging.getLogger("sakshamai.scheduler.jobs")

last_news_score = 65
last_news_time = 0

async def run_fusion_cycle():
    """
    Rapid 1-second live telemetry fusion cycle.
    Updates vessel coordinates, drifts oil prices, updates pipeline stats,
    and runs periodic Gemini AI news scoring every 30s so rate limits are never exceeded.
    """
    global last_news_score, last_news_time
    now_ts = datetime.now(timezone.utc).timestamp()

    # Periodically poll Gemini for news scoring every 30s
    if now_ts - last_news_time > 30:
        last_news_time = now_ts
        try:
            async with AsyncSessionLocal() as db:
                news_res = await score_corridor_news(db, "hormuz")
                last_news_score = news_res.get("score", 65)
        except Exception as exc:
            logger.debug("Periodic news scoring notice: %s", exc)

    async with AsyncSessionLocal() as db:
        try:
            # 1. Update vessel telemetry (speed, heading, lat, lon)
            v_res = await db.execute(select(VesselModel))
            vessels = v_res.scalars().all()
            for v in vessels:
                if v.id.startswith("v-ais-"):
                    continue
                v.speed = round(max(0.0, min(24.0, v.speed + (random.random() - 0.5) * 0.5)), 1)
                v.heading = (v.heading + random.randint(-3, 3)) % 360
                v.lat = round(v.lat + (random.random() - 0.5) * 0.008, 4)
                v.lon = round(v.lon + (random.random() - 0.5) * 0.008, 4)

            # 2. Update Risk Scores for all routes
            r_res = await db.execute(select(RiskScoreModel))
            risk_scores = r_res.scalars().all()

            for rs in risk_scores:
                base = last_news_score if "hormuz" in rs.route_id or "red_sea" in rs.route_id else 24
                drift = random.randint(-3, 3)
                new_score = max(5, min(95, base + drift))
                rs.hazard_score = new_score
                rs.risk_tier = tier_for_score(new_score)

            # 3. Update Corridor Risks
            c_res = await db.execute(select(CorridorRiskModel))
            corridor_risks = c_res.scalars().all()
            for cr in corridor_risks:
                c_base = last_news_score if cr.corridor_id == "hormuz" else 25
                c_score = max(5, min(95, c_base + random.randint(-2, 2)))
                cr.hazard_score = c_score
                cr.risk_tier = tier_for_score(c_score)

            # 4. Update Pipeline Throughput
            p_res = await db.execute(select(PipelineStatusModel))
            pipelines = p_res.scalars().all()
            for p in pipelines:
                p.throughput = round(max(5.0, p.throughput + (random.random() - 0.5) * 3.0), 1)

            # 5. Drift Prices slightly for live benchmark charts
            p_res_prices = await db.execute(select(PricePointModel).order_by(PricePointModel.t.desc()).limit(1))
            last_price = p_res_prices.scalar_one_or_none()
            if last_price:
                last_price.brent = round(max(70.0, min(95.0, last_price.brent + (random.random() - 0.5) * 0.15)), 2)
                last_price.wti = round(last_price.brent - 3.8, 2)
                last_price.dubai = round(last_price.brent - 1.8, 2)

            await db.commit()
        except Exception as exc:
            logger.error("Rapid fusion cycle error: %s", exc)
