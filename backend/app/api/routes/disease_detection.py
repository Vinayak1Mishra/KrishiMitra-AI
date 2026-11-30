import os
import shutil
from typing import Optional, List, Dict, Any
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request, status
from pydantic import BaseModel, Field

from app.core.config import settings
from app.core.database import get_database
from app.core.security import get_current_user
from app.services.disease_detector import disease_detector
from app.services.disease_knowledge import DISEASE_KNOWLEDGE

router = APIRouter(prefix="/disease", tags=["AI Crop Disease Detection (Crop Doctor)"])

ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"]
MAX_FILE_BYTES = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024

class DiagnosisResponse(BaseModel):
    id: Optional[str] = None
    image_url: str
    status: str
    message: str
    crop: Optional[str] = None
    disease_name_hi: Optional[str] = None
    disease_name_en: Optional[str] = None
    health_status: str
    confidence: Optional[float] = None
    entropy: Optional[float] = None
    blur_score: Optional[float] = None
    symptoms: Optional[str] = None
    organic_treatment: List[str] = []
    chemical_treatment: List[str] = []
    prevention: List[str] = []
    is_demo: bool = False
    created_at: Optional[datetime] = None

class DiagnosisHistoryItem(BaseModel):
    id: str
    image_url: str
    crop: Optional[str] = None
    disease_name_hi: Optional[str] = None
    disease_name_en: Optional[str] = None
    health_status: str
    confidence: Optional[float] = None
    created_at: datetime
    is_demo: bool = False

@router.post("/analyze", response_model=DiagnosisResponse)
async def analyze_crop_image(
    request: Request,
    file: UploadFile = File(...),
    crop_hint: Optional[str] = Form(None),
    db = Depends(get_database)
):
    """
    Upload and diagnose a crop leaf image using AI Computer Vision.
    Performs image validation, blur check, CNN forward pass, and returns
    evidence-backed organic & chemical treatment solutions.
    """
    # 1. Validate MIME
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{file.content_type}'. Please upload JPEG, PNG or WebP images."
        )

    # 2. Read & Check File Size
    contents = await file.read()
    if len(contents) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum upload size of {settings.MAX_UPLOAD_SIZE_MB}MB."
        )

    # 3. Save to uploads
    now = datetime.utcnow()
    timestamp_str = now.strftime("%Y%m%d_%H%M%S")
    clean_name = f"{timestamp_str}_{file.filename.replace(' ', '_')}"
    saved_path = os.path.join(settings.UPLOAD_DIR, clean_name)

    with open(saved_path, "wb") as f:
        f.write(contents)

    # 4. Execute AI Diagnosis
    result = disease_detector.analyze(saved_path, crop_hint=crop_hint)

    # 5. Format Public URL
    base_url = str(request.base_url).rstrip('/')
    image_url = f"{base_url}/uploads/{clean_name}"

    # 6. Check if request has JWT authorization header
    auth_header = request.headers.get("Authorization")
    user_id = "anonymous"
    if auth_header and auth_header.startswith("Bearer "):
        token = auth_header.split(" ")[1]
        try:
            from app.core.security import decode_access_token
            payload = decode_access_token(token)
            user_id = payload.get("sub", "anonymous")
        except Exception:
            pass

    # 7. Persist to MongoDB
    record_doc = {
        "user_id": user_id,
        "file_name": file.filename,
        "image_url": image_url,
        "status": result["status"],
        "crop": result.get("crop"),
        "disease_name_hi": result.get("disease_name_hi"),
        "disease_name_en": result.get("disease_name_en"),
        "health_status": result.get("health_status", "Uncertain"),
        "confidence": result.get("confidence"),
        "entropy": result.get("entropy"),
        "blur_score": result.get("blur_score"),
        "symptoms": result.get("symptoms"),
        "organic_treatment": result.get("organic_treatment", []),
        "chemical_treatment": result.get("chemical_treatment", []),
        "prevention": result.get("prevention", []),
        "is_demo": result.get("is_demo", False),
        "created_at": now
    }
    inserted = await db.disease_diagnoses.insert_one(record_doc)
    doc_id = str(inserted.inserted_id)

    return DiagnosisResponse(
        id=doc_id,
        image_url=image_url,
        status=result["status"],
        message=result["message"],
        crop=result.get("crop"),
        disease_name_hi=result.get("disease_name_hi"),
        disease_name_en=result.get("disease_name_en"),
        health_status=result.get("health_status", "Uncertain"),
        confidence=result.get("confidence"),
        entropy=result.get("entropy"),
        blur_score=result.get("blur_score"),
        symptoms=result.get("symptoms"),
        organic_treatment=result.get("organic_treatment", []),
        chemical_treatment=result.get("chemical_treatment", []),
        prevention=result.get("prevention", []),
        is_demo=result.get("is_demo", False),
        created_at=now
    )

@router.get("/history", response_model=List[DiagnosisHistoryItem])
async def get_diagnosis_history(
    current_user: dict = Depends(get_current_user),
    db = Depends(get_database)
):
    """Retrieve historical leaf scans and diagnoses for authenticated farmer."""
    cursor = db.disease_diagnoses.find({"user_id": current_user["id"]}).sort("created_at", -1).limit(30)
    items = []
    async for doc in cursor:
        items.append(DiagnosisHistoryItem(
            id=str(doc["_id"]),
            image_url=doc.get("image_url", ""),
            crop=doc.get("crop"),
            disease_name_hi=doc.get("disease_name_hi"),
            disease_name_en=doc.get("disease_name_en"),
            health_status=doc.get("health_status", "Uncertain"),
            confidence=doc.get("confidence"),
            created_at=doc.get("created_at", datetime.utcnow()),
            is_demo=doc.get("is_demo", False)
        ))
    return items

@router.get("/classes")
async def get_supported_disease_classes():
    """Retrieve list of officially supported plant diseases and crop categories."""
    return {
        "total_classes": len(DISEASE_KNOWLEDGE),
        "supported_crops": ["Soybean", "Wheat", "Chickpea", "Tomato", "Potato"],
        "classes": list(DISEASE_KNOWLEDGE.keys())
    }
