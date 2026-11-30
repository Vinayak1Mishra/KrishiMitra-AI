import os
import uuid
import aiofiles
from fastapi import APIRouter, File, UploadFile, Form, HTTPException, Depends
from typing import Optional, Dict, Any, List

from app.core.config import settings
from app.core.security import get_current_user_optional
from app.core.database import database
from app.services.produce_detector import produce_detector, PRODUCE_SPECS

router = APIRouter(prefix="/produce", tags=["Produce & Fruit Counter"])

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}


@router.get("/supported-crops")
async def get_supported_produce():
    """List all supported crops for fruit counting, average unit weights, and mandi benchmarks."""
    result = []
    for key, spec in PRODUCE_SPECS.items():
        result.append({
            "key": key,
            "name_hi": spec["name_hi"],
            "name_en": spec["name_en"],
            "avg_weight_kg": spec["avg_weight_kg"],
            "mandi_rate_per_kg": spec["mandi_rate_per_kg"],
            "shelf_life_days": spec["shelf_life_days"],
            "ideal_harvest_stage": spec["ideal_harvest_stage"]
        })
    return {
        "status": "success",
        "supported_crops": result,
        "engine": "YOLOv8 Object Detection & Color Ripeness Analysis"
    }


@router.post("/detect")
async def detect_and_count_produce(
    file: UploadFile = File(...),
    crop_hint: str = Form("tomato"),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional)
):
    """
    Analyze image to detect fruit/produce instances, compute count, classify ripeness,
    and estimate cluster harvest weight & market value.
    """
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # Save uploaded image
    filename = f"produce_{uuid.uuid4().hex[:10]}{ext}"
    os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
    file_path = os.path.join(settings.UPLOAD_DIR, filename)

    try:
        async with aiofiles.open(file_path, "wb") as out_file:
            content = await file.read()
            if len(content) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
                raise HTTPException(status_code=400, detail=f"File exceeds max size of {settings.MAX_UPLOAD_SIZE_MB}MB.")
            await out_file.write(content)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save uploaded image: {str(e)}")

    # Run produce detection
    try:
        analysis = produce_detector.analyze_produce(file_path, crop_hint=crop_hint)
        analysis["original_image_url"] = f"/uploads/{filename}"

        # If farmer is logged in, optionally log to audit store
        if current_user and database.db is not None:
            user_id = str(current_user.get("_id", current_user.get("id", "")))
            record = {
                "farmer_id": user_id,
                "crop": analysis["crop"],
                "total_count": analysis["total_count"],
                "estimated_weight_kg": analysis["estimated_weight_kg"],
                "estimated_market_value_inr": analysis["estimated_market_value_inr"],
                "created_at": analysis["timestamp"],
                "type": "produce_count"
            }
            try:
                await database.db.produce_logs.insert_one(record)
            except Exception:
                pass

        return {
            "status": "success",
            "data": analysis
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Detection failed: {str(e)}")


@router.get("/sample")
async def get_sample_produce():
    """Return an instant pre-computed sample scan for fast demonstration."""
    sample_analysis = {
        "crop": "tomato",
        "crop_name_hi": "टमाटर (Tomato)",
        "crop_name_en": "Tomato",
        "total_count": 8,
        "maturity_breakdown": {
            "ripe": 5,
            "turning": 2,
            "unripe": 1
        },
        "harvest_readiness_pct": 62.5,
        "estimated_weight_kg": 0.72,
        "estimated_market_value_inr": 17.28,
        "mandi_rate_per_kg": 24.0,
        "ideal_harvest_stage": "Turning to Pink/Red",
        "advisory_hi": "62.5% फसल परिपक्व (Ripe) है। अगले 2 दिनों में तुड़ाई (Picking) कर निकटतम मंडी भेजें।",
        "advisory_en": "62.5% of the produce is ripe. Begin harvesting within 48 hours for maximum market return.",
        "annotated_image_url": "/uploads/sample_produce_annotated.jpg",
        "detections": [
            {"box": [120, 140, 240, 260], "confidence": 0.94, "class_name": "tomato", "maturity": "ripe"},
            {"box": [260, 130, 370, 250], "confidence": 0.92, "class_name": "tomato", "maturity": "ripe"},
            {"box": [180, 270, 300, 390], "confidence": 0.89, "class_name": "tomato", "maturity": "ripe"},
            {"box": [320, 280, 430, 395], "confidence": 0.86, "class_name": "tomato", "maturity": "ripe"},
            {"box": [140, 410, 250, 520], "confidence": 0.88, "class_name": "tomato", "maturity": "ripe"},
            {"box": [350, 150, 450, 250], "confidence": 0.82, "class_name": "tomato", "maturity": "turning"},
            {"box": [270, 400, 370, 500], "confidence": 0.78, "class_name": "tomato", "maturity": "turning"},
            {"box": [400, 340, 490, 430], "confidence": 0.74, "class_name": "tomato", "maturity": "unripe"},
        ],
        "model_engine": "YOLOv8-Nano (COCO + Agri-Morphology Hybrid)",
        "timestamp": "2026-11-19 02:45:00"
    }
    return {
        "status": "success",
        "data": sample_analysis
    }
