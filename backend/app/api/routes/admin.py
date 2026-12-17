"""
KrishiMitra AI - Admin Dashboard & System Telemetry API Routes
Provides system overview, model telemetry, diagnosis logs, and platform health.
"""

from datetime import datetime
from typing import Optional, Dict, Any, List
from fastapi import APIRouter, Depends, Query, HTTPException, status
from pydantic import BaseModel

from app.core.database import database
from app.services.crop_recommender import crop_recommender
from app.services.yield_predictor import yield_predictor
from app.services.disease_detector import disease_detector
from app.services.produce_detector import PRODUCE_SPECS
from app.core.config import settings

router = APIRouter(prefix="/admin", tags=["Admin Dashboard & Telemetry"])


class AdminStatsResponse(BaseModel):
    system_status: str
    database_mode: str
    demo_mode: bool
    total_farmers: int
    total_farms: int
    total_diagnoses: int
    total_chat_messages: int
    total_whatsapp_logs: int
    models: Dict[str, Any]
    timestamp: str


@router.get("/stats", response_model=AdminStatsResponse)
async def get_admin_statistics():
    """
    Returns high-level system telemetry, user counts, and ML model performance metrics.
    """
    db = database.db

    total_farmers = await db.users.count_documents({})
    total_farms = await db.farms.count_documents({})
    total_diagnoses = await db.disease_diagnoses.count_documents({})
    total_chat_messages = await db.assistant_conversations.count_documents({})
    total_whatsapp = await db.whatsapp_messages.count_documents({})

    db_mode = "MongoDB" if database.is_connected else "In-memory (demo)"

    return AdminStatsResponse(
        system_status="online",
        database_mode=db_mode,
        demo_mode=settings.DEMO_MODE,
        total_farmers=total_farmers,
        total_farms=total_farms,
        total_diagnoses=total_diagnoses,
        total_chat_messages=total_chat_messages,
        total_whatsapp_logs=total_whatsapp,
        models={
            "crop_recommendation": {
                "algorithm": "Random Forest classifier (ONNX)",
                "accuracy": f"{crop_recommender.accuracy * 100:.1f}%",
                "supported_crops": len(crop_recommender.classes),
                "training_data": "2,160 simulated samples",
            },
            "yield_prediction": {
                "algorithm": "Random Forest regressor (ONNX)",
                "r2": round(yield_predictor.r2_score, 2),
                "mae_quintals": yield_predictor.mae,
                "training_data": "3,500 simulated samples",
            },
            "disease_detection": {
                "method": disease_detector.method,
                "supported_classes": len(disease_detector.classes),
            },
            "produce_counting": {
                "algorithm": "YOLOv8n (ONNX) with hue-based ripeness",
                "supported_crops": list(PRODUCE_SPECS),
            },
            "assistant": {"provider": settings.LLM_PROVIDER if settings.llm_enabled else "knowledge-base"},
        },
        timestamp=datetime.utcnow().isoformat()
    )


@router.get("/recent-diagnoses")
async def get_recent_diagnoses(limit: int = Query(default=15, le=50)):
    """
    Recent leaf checks across the platform, without any farmer details.
    """
    db = database.db
    cursor = db.disease_diagnoses.find({}).sort("created_at", -1).limit(limit)
    records = await cursor.to_list(length=limit)

    # This endpoint is public, so never include who the farmer is or their photo
    public = ("crop", "disease_name_hi", "disease_name_en", "health_status", "method", "created_at")
    records = [{k: r.get(k) for k in public} for r in records]

    return {"count": len(records), "diagnoses": records}
