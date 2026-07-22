import httpx
import logging
from app.core.config import settings

logger = logging.getLogger("sakshamai.clients.gemini")

async def call_gemini(
    system_prompt: str,
    user_prompt: str,
    *,
    timeout: float = 6.0,
    temperature: float = 0.1,
) -> str:
    """
    Call Google Gemini API with timeout and system/user prompts.
    Uses official google.genai SDK if available, or falls back to direct REST client.
    """
    if not settings.GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is not configured")

    try:
        from google import genai
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=f"{system_prompt}\n\n{user_prompt}",
            config={"temperature": temperature},
        )
        if response.text:
            return response.text
    except ImportError:
        pass
    except Exception as exc:
        logger.warning("Gemini SDK call failed, attempting direct REST: %s", exc)

    # Direct HTTP fallback to Gemini REST endpoint (v1beta gemini-2.5-flash)
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
    payload = {
        "contents": [
            {
                "parts": [
                    {"text": f"System Instructions:\n{system_prompt}\n\nUser Input:\n{user_prompt}"}
                ]
            }
        ],
        "generationConfig": {"temperature": temperature},
    }

    async with httpx.AsyncClient(timeout=timeout) as client:
        res = await client.post(url, json=payload)
        if res.status_code == 200:
            data = res.json()
            candidates = data.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts:
                    return parts[0].get("text", "")
        raise ValueError(f"Gemini API error status {res.status_code}: {res.text}")
