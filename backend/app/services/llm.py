"""Thin HTTP clients for the optional LLM providers: Gemini, Groq and OpenAI."""
import base64
import json
import logging
from typing import Any, Dict, List, Optional

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

DEFAULT_MODEL = {"gemini": "gemini-flash-latest", "groq": "llama-3.3-70b-versatile", "openai": "gpt-4o-mini"}
OPENAI_STYLE_URL = {
    "groq": "https://api.groq.com/openai/v1/chat/completions",
    "openai": "https://api.openai.com/v1/chat/completions",
}


def model_name() -> str:
    return settings.LLM_MODEL_NAME or DEFAULT_MODEL.get(settings.LLM_PROVIDER, "")


async def _gemini(body: Dict[str, Any]) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name()}:generateContent"
    async with httpx.AsyncClient(timeout=25.0) as client:
        r = await client.post(url, json=body, headers={"x-goog-api-key": settings.LLM_API_KEY})
        r.raise_for_status()
        return "".join(p.get("text", "") for p in r.json()["candidates"][0]["content"]["parts"])


async def chat(system: str, message: str, history: Optional[List[Dict[str, str]]] = None) -> Optional[str]:
    """Returns the reply, or None when no provider is set up or the call fails."""
    if not settings.llm_enabled:
        return None
    turns = [*(history or []), {"role": "user", "text": message}]
    try:
        if settings.LLM_PROVIDER == "gemini":
            return await _gemini({
                "system_instruction": {"parts": [{"text": system}]},
                "contents": [
                    {"role": "model" if t["role"] == "assistant" else "user", "parts": [{"text": t["text"]}]} for t in turns
                ],
            })
        async with httpx.AsyncClient(timeout=25.0) as client:
            r = await client.post(
                OPENAI_STYLE_URL[settings.LLM_PROVIDER],
                headers={"Authorization": f"Bearer {settings.LLM_API_KEY}"},
                json={"model": model_name(), "messages": [
                    {"role": "system", "content": system},
                    *({"role": t["role"], "content": t["text"]} for t in turns),
                ]},
            )
            r.raise_for_status()
            return r.json()["choices"][0]["message"]["content"]
    except Exception as e:
        logger.warning("LLM call failed: %s", type(e).__name__)
        return None


async def vision_json(prompt: str, jpeg: bytes) -> Optional[Dict[str, Any]]:
    """Ask Gemini about an image and parse its JSON answer."""
    try:
        text = await _gemini({
            "contents": [{"role": "user", "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(jpeg).decode()}},
            ]}],
            "generationConfig": {"responseMimeType": "application/json"},
        })
        answer = json.loads(text)
        return answer if isinstance(answer, dict) else None
    except Exception as e:
        logger.warning("Gemini vision call failed: %s", type(e).__name__)
        return None
