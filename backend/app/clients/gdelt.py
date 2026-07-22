import httpx
import logging
from typing import List
from app.core.config import settings

logger = logging.getLogger("sakshamai.clients.gdelt")

async def fetch_gdelt_headlines(corridor: str) -> List[str]:
    """
    Fetch news headlines related to maritime chokepoints from GDELT or return structured fallbacks.
    """
    try:
        query_map = {
            "hormuz": "Strait of Hormuz tanker shipping",
            "red_sea": "Bab el Mandeb Red Sea attack vessel",
            "malacca": "Strait of Malacca maritime security",
            "arabian_sea": "Arabian Sea oil tanker piracy security",
        }
        query = query_map.get(corridor.lower(), "maritime oil shipping security")
        url = f"https://api.gdeltproject.org/api/v2/doc/doc?query={query}&mode=artlist&maxrecords=10&format=json"

        async with httpx.AsyncClient(timeout=8.0) as client:
            res = await client.get(url)
            if res.status_code == 200:
                data = res.json()
                articles = data.get("articles", [])
                headlines = [a.get("title") for a in articles if a.get("title")]
                if headlines:
                    return headlines[:10]
    except Exception as exc:
        logger.warning("GDELT fetch error for %s: %s", corridor, exc)

    # Fallback headlines if GDELT is offline or rate-limited
    fallback_map = {
        "hormuz": [
            "Naval patrols stepped up near Strait of Hormuz following vessel loiter warnings",
            "Diplomatic discussions continue regarding Persian Gulf maritime transit safety",
            "Tanker traffic through Hormuz remains steady amidst regional security watch",
        ],
        "red_sea": [
            "Maritime advisory issued for Bab-el-Mandeb southern approach",
            "Shipping lines monitor Red Sea transit costs and insurance surcharges",
        ],
        "malacca": [
            "Joint sea patrols report normal transit flow in Malacca Strait",
        ],
        "arabian_sea": [
            "Coast Guard conducts routine surveillance across Arabian Sea shipping lanes",
        ],
    }
    return fallback_map.get(corridor.lower(), ["Routine maritime shipping traffic logged."])
