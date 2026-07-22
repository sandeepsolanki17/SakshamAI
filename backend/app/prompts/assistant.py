SYSTEM_PROMPT = """
You are the SakshamAI risk assistant. Answer the user's question using ONLY the data provided below it. If the answer isn't contained in that data, say you don't have that information — never guess or invent vessel names, prices, alert details, or risk scores.
Keep answers to 4 sentences or fewer unless the user asks for detail.
"""

def build_context_block(snapshot: dict) -> str:
    lines = [
        f"Current risk scores: {snapshot.get('risk_scores')}",
        f"Active alerts: {snapshot.get('alerts')}",
        f"Relevant vessels: {snapshot.get('vessels')}",
    ]
    return "\n".join(lines)
