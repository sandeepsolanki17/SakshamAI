import logging
from typing import Dict, Any
from app.prompts.assistant import SYSTEM_PROMPT, build_context_block
from app.clients.gemini import call_gemini
from app.scheduler.poll import with_retry

logger = logging.getLogger("sakshamai.assistant")

def fallback_summary(snapshot: dict) -> str:
    alerts_count = len(snapshot.get("alerts", []))
    risk_scores = snapshot.get("risk_scores", [])
    highest = "optimal"
    if risk_scores:
        scores = [r.get("hazardScore", 0) for r in risk_scores]
        max_s = max(scores) if scores else 0
        if max_s > 75:
            highest = "critical_crisis"
        elif max_s > 50:
            highest = "significant_disruption"
        elif max_s > 25:
            highest = "early_friction"

    return f"{alerts_count} active alerts. Highest risk tier: {highest}. Operational telemetry monitoring active corridors."

async def answer_query(question: str, snapshot: dict) -> Dict[str, Any]:
    try:
        async def attempt():
            context = build_context_block(snapshot)
            return await call_gemini(
                SYSTEM_PROMPT, f"{context}\n\nQuestion: {question}", timeout=6.0, temperature=0.2
            )

        answer_text = await with_retry(attempt, attempts=2, base_delay=1.0)
        return {"answer": answer_text, "degraded": False}
    except Exception as exc:
        logger.warning("assistant query failed: %s", exc)
        # Deterministic fallback summary matching Section 9 of Resilience Addendum
        return {"answer": fallback_summary(snapshot), "degraded": True}
