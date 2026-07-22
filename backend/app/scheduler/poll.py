import asyncio
import random
import logging
from typing import Callable, Any

logger = logging.getLogger("sakshamai.scheduler")

async def with_retry(
    fn: Callable[[], Any],
    *,
    attempts: int = 3,
    base_delay: float = 1.5,
) -> Any:
    """
    Bounded exponential backoff retry with random jitter.
    Absorbs transient network/rate-limit blips.
    """
    last_exc = None
    for attempt in range(attempts):
        try:
            return await fn()
        except Exception as exc:
            last_exc = exc
            delay = base_delay * (2 ** attempt) + random.uniform(0, 0.5)
            logger.warning(
                "Attempt %s/%s failed: %s (retrying in %.1fs)",
                attempt + 1,
                attempts,
                exc,
                delay,
            )
            await asyncio.sleep(delay)
    raise last_exc
