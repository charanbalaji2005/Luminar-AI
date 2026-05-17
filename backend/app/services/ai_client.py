from google import genai
from google.genai import types
from app.core.config import settings

_client = None


def get_client() -> genai.Client:
    global _client
    if _client is None:
        _client = genai.Client(api_key=settings.GEMINI_API_KEY)
    return _client


async def generate(system: str, user_prompt: str, max_tokens: int = 4096) -> str:
    """Call Gemini API synchronously (runs in thread pool for async contexts)"""
    import asyncio
    loop = asyncio.get_event_loop()

    def _call():
        client = get_client()
        response = client.models.generate_content(
            model='gemini-3-flash-preview',
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system,
                max_output_tokens=max_tokens,
            )
        )
        return response.text

    return await loop.run_in_executor(None, _call)
