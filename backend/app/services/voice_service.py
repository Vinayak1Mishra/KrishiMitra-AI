"""
KrishiMitra AI - Voice Processing Service
Handles audio transcription and Text-to-Speech generation
"""

import io
import logging
import os
import uuid
from datetime import datetime
from typing import Dict, Any, Optional

logger = logging.getLogger(__name__)

UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "uploads", "voice"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

SUPPORTED_AUDIO_TYPES = {
    "audio/wav", "audio/x-wav",
    "audio/mp4", "audio/m4a", "audio/x-m4a",
    "audio/ogg", "audio/webm",
    "audio/mpeg", "audio/mp3",
    "application/octet-stream",  # Some browsers send this for audio blobs
}

MAX_AUDIO_BYTES = 10 * 1024 * 1024  # 10 MB


class VoiceService:
    """
    Voice processing service for KrishiMitra AI.
    
    Transcription strategy:
    1. If a Whisper-compatible model (openai-whisper or faster-whisper) is installed locally,
       perform offline transcription using it.
    2. Otherwise, return a structured demo response indicating that server-side transcription
       requires whisper installation, and fall back to browser Web Speech API on the client side.
    
    TTS is handled entirely on the frontend via Web Speech API (SpeechSynthesisUtterance).
    """

    def __init__(self):
        self.whisper_model = None
        self._try_load_whisper()

    def _try_load_whisper(self):
        """Attempt to load a local whisper model for server-side transcription."""
        try:
            import whisper
            self.whisper_model = whisper.load_model("base")
            logger.info("✅ OpenAI Whisper 'base' model loaded for server-side transcription.")
        except ImportError:
            logger.info("ℹ️ Whisper not installed. Voice transcription will use browser Web Speech API fallback.")
        except Exception as e:
            logger.warning(f"⚠️ Whisper load error: {e}. Using browser fallback.")

    async def save_audio(self, audio_bytes: bytes, filename: str) -> str:
        """Save uploaded audio file and return the saved path."""
        timestamp = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
        safe_name = f"{timestamp}_{uuid.uuid4().hex[:8]}_{filename}"
        saved_path = os.path.join(UPLOAD_DIR, safe_name)
        with open(saved_path, "wb") as f:
            f.write(audio_bytes)
        logger.info(f"Voice audio saved: {saved_path} ({len(audio_bytes)} bytes)")
        return saved_path

    async def transcribe(self, audio_path: str, language: str = "hi") -> Dict[str, Any]:
        """
        Transcribe audio file to text.
        Returns dict with 'text', 'language', 'is_demo', and 'method'.
        """
        if self.whisper_model:
            try:
                result = self.whisper_model.transcribe(
                    audio_path,
                    language=language if language in ["hi", "en"] else None,
                    fp16=False
                )
                return {
                    "text": result.get("text", "").strip(),
                    "language": result.get("language", language),
                    "is_demo": False,
                    "method": "whisper-base-local",
                    "segments": len(result.get("segments", []))
                }
            except Exception as e:
                logger.error(f"Whisper transcription error: {e}")
                return {
                    "text": "",
                    "language": language,
                    "is_demo": True,
                    "method": "whisper-error-fallback",
                    "error": str(e)
                }
        else:
            # No server-side model available — client should use Web Speech API
            return {
                "text": "",
                "language": language,
                "is_demo": True,
                "method": "browser-web-speech-api",
                "message": "Server-side whisper not available. Use browser Web Speech API for real-time transcription."
            }

    async def generate_speech(self, text: str, language: str = "hi") -> Optional[bytes]:
        """
        Generate speech audio from text (server-side TTS).
        Currently delegates to browser-side Web Speech API.
        Returns None to indicate client-side TTS should be used.
        """
        # Server-side TTS (e.g., gTTS or pyttsx3) can be added here.
        # For now, TTS is handled entirely on the frontend via SpeechSynthesisUtterance.
        return None


# Global singleton
voice_service = VoiceService()
