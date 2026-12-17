"""
KrishiMitra AI - Voice Assistant API Routes
Handles audio upload, transcription, and voice-based AI queries
"""

import os
from datetime import datetime
from typing import Optional, Dict, Any
from fastapi import APIRouter, Depends, UploadFile, File, Form, HTTPException, status
from pydantic import BaseModel

from app.core.database import database
from app.core.security import get_current_user_optional
from app.services.voice_service import voice_service, SUPPORTED_AUDIO_TYPES, MAX_AUDIO_BYTES
from app.services.farm_memory import load_farm_memory
from app.services.ai_assistant import ai_assistant_service

router = APIRouter(prefix="/voice", tags=["Voice Assistant"])


class TranscriptionResponse(BaseModel):
    text: str
    language: str
    is_demo: bool
    method: str
    message: str = ""


class VoiceChatResponse(BaseModel):
    transcription: dict
    ai_reply: str
    provider: str
    is_demo: bool
    farm_memory_active: bool
    created_at: str


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(
    file: UploadFile = File(...),
    language: str = Form(default="hi"),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)
):
    """
    Upload a voice recording (.wav, .m4a, .ogg, .webm, .mp3) for server-side transcription.
    If Whisper is not installed, returns guidance to use browser Web Speech API.
    """
    # Validate MIME type
    content_type = file.content_type or "application/octet-stream"
    if content_type not in SUPPORTED_AUDIO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format '{content_type}'. Supported: wav, m4a, ogg, webm, mp3."
        )

    # Read and validate size
    audio_bytes = await file.read()
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Audio file too large ({len(audio_bytes) // (1024*1024)}MB). Maximum: 10MB."
        )

    # Save audio
    saved_path = await voice_service.save_audio(audio_bytes, file.filename or "recording.wav")

    # Transcribe
    try:
        result = await voice_service.transcribe(saved_path, language=language)
    finally:
        os.remove(saved_path)

    # Log to database
    db = database.db
    user_id = str(current_user.get("_id", current_user.get("id", ""))) if current_user else "anonymous"
    await db.voice_logs.insert_one({
        "user_id": user_id,
        "language": language,
        "transcription": result.get("text", ""),
        "method": result.get("method", "unknown"),
        "is_demo": result.get("is_demo", True),
        "created_at": datetime.utcnow().isoformat()
    })

    return TranscriptionResponse(
        text=result.get("text", ""),
        language=result.get("language", language),
        is_demo=result.get("is_demo", True),
        method=result.get("method", "unknown"),
        message=result.get("message", "")
    )


@router.post("/chat", response_model=VoiceChatResponse)
async def voice_chat(
    file: UploadFile = File(...),
    language: str = Form(default="hi"),
    session_id: str = Form(default="voice-session"),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)
):
    """
    End-to-end voice interaction: Upload audio → Transcribe → AI Assistant → Response.
    If server-side transcription is unavailable, returns empty transcription with guidance.
    The client can then use Web Speech API for transcription and call /api/assistant/chat directly.
    """
    content_type = file.content_type or "application/octet-stream"
    if content_type not in SUPPORTED_AUDIO_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported audio format: {content_type}"
        )

    audio_bytes = await file.read()
    if len(audio_bytes) > MAX_AUDIO_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Audio file exceeds 10MB limit."
        )

    # Save and transcribe
    saved_path = await voice_service.save_audio(audio_bytes, file.filename or "voice_chat.wav")
    try:
        transcription = await voice_service.transcribe(saved_path, language=language)
    finally:
        os.remove(saved_path)

    text = transcription.get("text", "").strip()

    # If no transcription text, return guidance
    if not text:
        return VoiceChatResponse(
            transcription=transcription,
            ai_reply=(
                "सर्वर पर ऑडियो ट्रांसक्रिप्शन उपलब्ध नहीं है। "
                "कृपया ब्राउज़र के माइक्रोफ़ोन बटन का उपयोग करें, जो Web Speech API से सीधे आपकी आवाज़ पहचानेगा।"
                if language == "hi" else
                "Server-side audio transcription is not available. "
                "Please use the microphone button in the browser, which uses Web Speech API for real-time recognition."
            ),
            provider="voice-fallback",
            is_demo=True,
            farm_memory_active=False,
            created_at=datetime.utcnow().isoformat()
        )

    farm_memory = await load_farm_memory(database.db, current_user)

    # Get AI response
    ai_result = await ai_assistant_service.chat(
        message=text,
        farm_memory=farm_memory,
        lang=language
    )

    return VoiceChatResponse(
        transcription=transcription,
        ai_reply=ai_result["reply"],
        provider=ai_result["provider"],
        is_demo=ai_result["is_demo"],
        farm_memory_active=ai_result["farm_memory_active"],
        created_at=datetime.utcnow().isoformat()
    )


@router.get("/capabilities")
def get_voice_capabilities():
    """Returns the server's voice processing capabilities."""
    return {
        "server_transcription_available": voice_service.whisper_model is not None,
        "transcription_model": "whisper-base" if voice_service.whisper_model else None,
        "supported_audio_formats": ["wav", "m4a", "ogg", "webm", "mp3"],
        "max_audio_size_mb": 10,
        "supported_languages": ["hi", "en"],
        "tts_method": "browser-web-speech-api",
        "recommendation": (
            "Use browser Web Speech API for real-time voice recognition (recommended). "
            "Upload audio files to /api/voice/transcribe for server-side processing."
        )
    }
