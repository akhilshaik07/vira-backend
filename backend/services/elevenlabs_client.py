from typing import AsyncGenerator

import httpx

from config import settings

ELEVEN_URL = (
    f"https://api.elevenlabs.io/v1/text-to-speech"
    f"/{settings.elevenlabs_voice_id}/stream"
)

HEADERS = {
    "xi-api-key": settings.elevenlabs_api_key,
    "Content-Type": "application/json",
    "Accept": "audio/mpeg",
}


async def stream_tts(text: str) -> AsyncGenerator[bytes, None]:
    """Async generator that streams MP3 audio bytes from ElevenLabs TTS.

    Args:
        text: The text to synthesize.

    Yields:
        Raw MP3 audio bytes in chunks (~4 KB each).
    """
    payload = {
        "text": text,
        "model_id": "eleven_flash_v2_5",
        "voice_settings": {
            "stability": 0.5,
            "similarity_boost": 0.8,
            "style": 0.2,
            "use_speaker_boost": True,
        },
    }
    async with httpx.AsyncClient(timeout=30) as client:
        async with client.stream(
            "POST", ELEVEN_URL, headers=HEADERS, json=payload
        ) as resp:
            resp.raise_for_status()
            async for chunk in resp.aiter_bytes(4096):
                if chunk:
                    yield chunk
