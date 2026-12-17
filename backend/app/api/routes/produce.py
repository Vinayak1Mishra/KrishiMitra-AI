from datetime import datetime
from typing import Any, Dict, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.core.config import settings
from app.core.database import get_database
from app.core.security import get_current_user_optional
from app.services.image_utils import open_rgb
from app.services.produce_detector import PRODUCE_SPECS, produce_detector

router = APIRouter(prefix="/produce", tags=["Produce & Fruit Counter"])


@router.get("/supported-crops")
async def get_supported_produce():
    """Crops the counter supports, with the unit weight and price used in estimates."""
    return {
        "status": "success",
        "supported_crops": [{"key": k, **{f: v for f, v in s.items() if f != "coco"}} for k, s in PRODUCE_SPECS.items()],
    }


@router.post("/detect")
async def detect_and_count_produce(
    file: UploadFile = File(...),
    crop_hint: str = Form("tomato"),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional),
    db=Depends(get_database),
):
    """Count produce in a photo, judge ripeness, and estimate weight and value."""
    contents = await file.read()
    if len(contents) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(status_code=400, detail=f"The photo is larger than {settings.MAX_UPLOAD_SIZE_MB} MB.")
    try:
        img = open_rgb(contents)
    except Exception:
        raise HTTPException(status_code=400, detail="This photo could not be opened. Choose a JPG, PNG or WebP photo.")
    analysis = produce_detector.analyze_produce(img, crop_hint=crop_hint)
    if current_user:
        await db.produce_logs.insert_one({
            "user_id": current_user["id"], "created_at": datetime.utcnow(),
            **{k: analysis[k] for k in ("crop", "total_count", "estimated_weight_kg", "estimated_market_value_inr")},
        })
    return {"status": "success", "data": analysis}
