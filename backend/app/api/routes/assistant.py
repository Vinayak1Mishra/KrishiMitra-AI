"""
KrishiMitra AI - AI Farming Assistant API Routes
Provides contextual chat with Personal Farm Memory & Agricultural RAG
"""

from datetime import datetime
from typing import Literal, Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel, Field

from app.core.database import database
from app.core.security import get_current_user_optional
from app.services.farm_memory import load_farm_memory
from app.services.ai_assistant import ai_assistant_service

router = APIRouter(prefix="/assistant", tags=["AI Farming Assistant"])


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000, description="Farmer message or agricultural question")
    lang: Literal["hi", "en"] = Field(default="hi", description="Language preference: 'hi' or 'en'")
    session_id: Optional[str] = Field(default="default-session", description="Client session identifier")
    farm_id: Optional[str] = Field(default=None, description="Optional farm ID for contextual scoping")


class ChatResponse(BaseModel):
    reply: str
    provider: str
    is_demo: bool
    retrieved_sources: List[Dict[str, Any]]
    farm_memory_active: bool
    created_at: str


@router.post("/chat", response_model=ChatResponse)
async def chat_with_assistant(
    request: ChatRequest,
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)
):
    """
    Main conversational chat endpoint.
    Retrieves farmer's Farm Memory and RAG agricultural docs, then synthesizes a verified answer.
    """
    clean_msg = request.message.strip() if request.message else ""
    if not clean_msg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="संदेश खाली नहीं हो सकता (Message cannot be empty)."
        )

    db = database.db
    farm_memory = await load_farm_memory(db, current_user)
    user_id_ref = current_user["id"] if current_user else "anonymous"

    # The last few turns let an LLM follow "and how much per acre?" style questions
    past = await db.assistant_conversations.find(
        {"user_id": user_id_ref, "session_id": request.session_id}
    ).sort("created_at", -1).limit(3).to_list(length=3)
    history = []
    for turn in reversed(past):
        history += [{"role": "user", "text": turn["user_message"]}, {"role": "assistant", "text": turn["ai_reply"]}]

    result = await ai_assistant_service.chat(
        message=clean_msg, farm_memory=farm_memory, history=history, lang=request.lang
    )

    created_iso = datetime.utcnow().isoformat()

    # Save to conversations log
    if db is not None:
        try:
            await db.assistant_conversations.insert_one({
                "user_id": user_id_ref,
                "session_id": request.session_id,
                "user_message": clean_msg,
                "ai_reply": result["reply"],
                "provider": result["provider"],
                "lang": request.lang,
                "farm_memory_used": result["farm_memory_active"],
                "created_at": created_iso
            })
        except Exception:
            pass

    return ChatResponse(
        reply=result["reply"],
        provider=result["provider"],
        is_demo=result["is_demo"],
        retrieved_sources=result["retrieved_sources"],
        farm_memory_active=result["farm_memory_active"],
        created_at=created_iso
    )


@router.get("/history")
async def get_chat_history(
    session_id: str = Query(default="default-session"),
    limit: int = Query(default=20, le=50),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)
):
    """Fetches recent conversation turns for the user or active session."""
    db = database.db
    query = {"session_id": session_id, "user_id": current_user["id"] if current_user else "anonymous"}
    records = await db.assistant_conversations.find(query).sort("created_at", -1).limit(limit).to_list(length=limit)
    records.reverse()

    messages = []
    for r in records:
        messages.append({
            "sender": "user",
            "text": r.get("user_message", ""),
            "created_at": r.get("created_at")
        })
        messages.append({
            "sender": "assistant",
            "text": r.get("ai_reply", ""),
            "provider": r.get("provider", "simulation"),
            "created_at": r.get("created_at")
        })

    return {"session_id": session_id, "messages": messages}


@router.delete("/history")
async def clear_chat_history(
    session_id: str = Query(default="default-session"),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)
):
    """Clears conversation history for the current session."""
    db = database.db
    query = {"session_id": session_id, "user_id": current_user["id"] if current_user else "anonymous"}
    res = await db.assistant_conversations.delete_many(query)
    return {"message": "Chat history cleared", "deleted_count": getattr(res, "deleted_count", 1)}


@router.get("/suggested-prompts")
def get_suggested_prompts():
    """Returns categorized quick-prompt starter chips in Hindi and English."""
    return {
        "prompts_hi": [
            {"id": "p1", "crop": "सोयाबीन", "text": "सोयाबीन की पत्तियों में पीलापन आ रहा है, क्या करें?"},
            {"id": "p2", "crop": "गेहूं", "text": "गेहूं में पहली सिंचाई (CRI) कब करनी चाहिए और कितना यूरिया दें?"},
            {"id": "p3", "crop": "चना", "text": "चना में इल्ली (घाटी छेदक) के नियंत्रण का सबसे अच्छा उपाय क्या है?"},
            {"id": "p4", "crop": "खाद/मिट्टी", "text": "मेरे खेत की काली मिट्टी के लिए NPK और जिंक की सही मात्रा क्या है?"},
            {"id": "p5", "crop": "सरकारी योजना", "text": "प्रधानमंत्री फसल बीमा योजना और सीएम किसान कल्याण योजना का लाभ कैसे लें?"}
        ],
        "prompts_en": [
            {"id": "p1", "crop": "Soybean", "text": "Why are my soybean leaves turning yellow, and how to treat it?"},
            {"id": "p2", "crop": "Wheat", "text": "When is the first irrigation (CRI) needed for wheat and how much urea?"},
            {"id": "p3", "crop": "Gram", "text": "What is the best IPM strategy for chickpea pod borer?"},
            {"id": "p4", "crop": "Fertilizer", "text": "What is the optimal NPK and Zinc dosage for deep black cotton soil?"},
            {"id": "p5", "crop": "Schemes", "text": "How do I claim benefits under PM-KISAN and PM Fasal Bima Yojana?"}
        ]
    }
