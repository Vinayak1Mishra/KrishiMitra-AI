"""
KrishiMitra AI - AI Farming Assistant API Routes
Provides contextual chat with Personal Farm Memory & Agricultural RAG
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel, Field

from app.core.database import database
from app.core.security import get_current_user_optional
from app.services.ai_assistant import ai_assistant_service

router = APIRouter(prefix="/assistant", tags=["AI Farming Assistant"])


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000, description="Farmer message or agricultural question")
    lang: str = Field(default="hi", description="Language preference: 'hi' or 'en'")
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
    if db is None:
        await database.connect()
        db = database.db
    farm_memory = None

    # Retrieve personal farm memory if authenticated or demo user
    if current_user:
        user_id = str(current_user.get("_id", current_user.get("id", "")))
        
        # 1. Fetch user's primary farm
        farm = await db.farms.find_one({"farmer_id": user_id})
        farm_id = str(farm.get("_id", farm.get("id", ""))) if farm else None
        
        # 2. Fetch active crops and soil data
        crops_list = []
        soil_dict = {}
        if farm_id:
            crops_cursor = db.crops.find({"farm_id": farm_id})
            crops = await crops_cursor.to_list(length=10)
            crops_list = [c.get("crop_name", "") for c in crops if c.get("crop_name")]

            soil = await db.soils.find_one({"farm_id": farm_id})
            if soil:
                soil_dict = {
                    "nitrogen": soil.get("nitrogen", 260),
                    "phosphorus": soil.get("phosphorus", 22),
                    "potassium": soil.get("potassium", 310),
                    "soil_ph": soil.get("soil_ph", 7.2)
                }

        # 3. Fetch latest disease diagnosis
        latest_diag = await db.disease_diagnoses.find_one(
            {"farmer_id": user_id},
            sort=[("created_at", -1)]
        )

        farm_memory = {
            "farmer_name": current_user.get("name", "किसान मित्र"),
            "village": current_user.get("village", farm.get("location_village", "Sanwer") if farm else "Sanwer"),
            "district": current_user.get("district", farm.get("location_district", "Indore") if farm else "Indore"),
            "land_acres": current_user.get("land_area_acres", farm.get("total_land_area", 4.5) if farm else 4.5),
            "soil_type": current_user.get("soil_type", farm.get("soil_type", "काली मिट्टी") if farm else "काली मिट्टी"),
            "active_crops": crops_list or ["Soybean (JS 20-34)", "Wheat (GW 322)"],
            "soil_npk": soil_dict or {"nitrogen": 260, "phosphorus": 22, "potassium": 310, "soil_ph": 7.3},
            "recent_disease": {
                "disease_name": latest_diag.get("disease_name_hi", latest_diag.get("disease_name", "None")),
                "health_status": latest_diag.get("health_status", "Healthy")
            } if latest_diag else None
        }
    else:
        # Default Malwa demo profile for unauthenticated exploratory use
        farm_memory = {
            "farmer_name": "रामेश पटेल",
            "village": "सांवेर",
            "district": "इंदौर",
            "land_acres": 4.5,
            "soil_type": "गहरी काली कपास मिट्टी (Deep Black Cotton Soil)",
            "active_crops": ["सोयाबीन (JS 20-34)", "गेहूं (GW 322)"],
            "soil_npk": {"nitrogen": 260, "phosphorus": 22, "potassium": 310, "soil_ph": 7.3},
            "recent_disease": None
        }

    # Generate contextualized AI reply
    result = await ai_assistant_service.chat(
        message=request.message,
        user_info=current_user,
        farm_memory=farm_memory,
        lang=request.lang
    )

    created_iso = datetime.utcnow().isoformat()

    # Save to conversations log
    user_id_ref = str(current_user.get("_id", current_user.get("id", ""))) if current_user else "anonymous"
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
    if db is None:
        await database.connect()
        db = database.db
    if not db:
        return {"session_id": session_id, "count": 0, "messages": []}

    query = {}
    if current_user:
        user_id = str(current_user.get("_id", current_user.get("id", "")))
        query = {"$or": [{"user_id": user_id}, {"session_id": session_id}]}
    else:
        query = {"session_id": session_id}

    cursor = db.assistant_conversations.find(query).sort("created_at", 1).limit(limit)
    records = await cursor.to_list(length=limit)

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
    query = {"session_id": session_id}
    if current_user:
        user_id = str(current_user.get("_id", current_user.get("id", "")))
        query = {"$or": [{"user_id": user_id}, {"session_id": session_id}]}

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
