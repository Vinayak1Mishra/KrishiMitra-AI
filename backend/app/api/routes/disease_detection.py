from datetime import datetime
from typing import Any, Dict, List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from app.core.config import settings
from app.core.database import get_database
from app.core.security import get_current_user, get_current_user_optional
from app.services.disease_detector import CROPS, disease_detector
from app.services.image_utils import data_url, open_rgb

router = APIRouter(prefix="/disease", tags=["AI Crop Disease Detection (Crop Doctor)"])

ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"]


class DiagnosisResponse(BaseModel):
    id: Optional[str] = None
    status: str
    message: str
    message_hi: Optional[str] = None
    crop: Optional[str] = None
    disease_key: Optional[str] = None
    disease_name_hi: Optional[str] = None
    disease_name_en: Optional[str] = None
    health_status: str
    method: Optional[str] = None
    confidence: Optional[float] = None
    certainty: Optional[str] = None
    entropy: Optional[float] = None
    blur_score: Optional[float] = None
    leaf_analysis: Optional[Dict[str, float]] = None
    symptoms: Optional[str] = None
    symptoms_en: Optional[str] = None
    organic_treatment: List[str] = []
    organic_treatment_en: List[str] = []
    chemical_treatment: List[str] = []
    chemical_treatment_en: List[str] = []
    prevention: List[str] = []
    prevention_en: List[str] = []
    created_at: Optional[datetime] = None


class DiagnosisHistoryItem(BaseModel):
    id: str
    thumbnail: Optional[str] = None
    crop: Optional[str] = None
    disease_name_hi: Optional[str] = None
    disease_name_en: Optional[str] = None
    health_status: str
    created_at: datetime


@router.post("/analyze", response_model=DiagnosisResponse)
async def analyze_crop_image(
    file: UploadFile = File(...),
    crop_hint: Optional[str] = Form(None),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional),
    db=Depends(get_database),
):
    """Check a leaf photo. The photo is processed in memory; signed-in farmers get a small thumbnail in their history."""
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(status_code=400, detail="Please upload a JPG, PNG or WebP photo.")
    contents = await file.read()
    if len(contents) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail=f"The photo is larger than {settings.MAX_UPLOAD_SIZE_MB} MB.")

    result = await disease_detector.analyze(contents, crop_hint=crop_hint)
    result["created_at"] = datetime.utcnow()
    if result["status"] != "REJECTED":
        record = dict(result)
        record["user_id"] = current_user["id"] if current_user else "anonymous"
        if current_user:
            record["thumbnail"] = data_url(open_rgb(contents), 160, 70)
        inserted = await db.disease_diagnoses.insert_one(record)
        result["id"] = str(inserted.inserted_id)
    return DiagnosisResponse(**result)


@router.get("/history", response_model=List[DiagnosisHistoryItem])
async def get_diagnosis_history(current_user: dict = Depends(get_current_user), db=Depends(get_database)):
    """Past leaf checks for the signed-in farmer."""
    cursor = db.disease_diagnoses.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(30)
    return [
        DiagnosisHistoryItem(id=str(d["_id"]), **{k: d.get(k) for k in DiagnosisHistoryItem.model_fields if k != "id"})
        async for d in cursor
    ]


@router.get("/classes")
async def get_supported_disease_classes():
    return {
        "total_classes": len(disease_detector.classes), "supported_crops": CROPS,
        "classes": disease_detector.classes, "method": disease_detector.method,
    }
