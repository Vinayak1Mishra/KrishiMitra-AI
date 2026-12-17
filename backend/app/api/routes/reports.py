"""PDF crop health reports."""
from datetime import datetime
from typing import Any, Dict, Literal, Optional

from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Query, Response

from app.api.routes.disease_detection import DiagnosisResponse
from app.core.database import get_database
from app.core.security import get_current_user, get_current_user_optional
from app.services.disease_detector import disease_detector
from app.services.pdf_report import pdf_report_service

router = APIRouter(prefix="/reports", tags=["PDF Reports"])
Lang = Literal["hi", "en"]


def _pdf(data: Dict[str, Any], farmer: Optional[Dict[str, Any]], lang: str, name: str) -> Response:
    return Response(
        content=pdf_report_service.generate_diagnosis_pdf(data, farmer, lang),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{name}.pdf"'},
    )


@router.post("/diagnosis/pdf")
async def diagnosis_pdf(
    diagnosis: DiagnosisResponse,
    lang: Lang = Query("hi"),
    current_user: Optional[Dict[str, Any]] = Depends(get_current_user_optional),
):
    """
    Build the PDF for a result the app is showing. The wording is looked up again from the disease
    key, so the report always carries this app's own treatment text.
    """
    data = disease_detector._result(
        diagnosis.disease_key, diagnosis.crop or "Soybean", diagnosis.method or "colour",
        leaf_analysis=diagnosis.leaf_analysis, created_at=diagnosis.created_at,
    )
    return _pdf(data, current_user, lang, "KrishiMitra-report")


@router.get("/diagnosis/{diagnosis_id}/pdf")
async def saved_diagnosis_pdf(
    diagnosis_id: str,
    lang: Lang = Query("hi"),
    current_user: Dict[str, Any] = Depends(get_current_user),
    db=Depends(get_database),
):
    """PDF for one of the signed-in farmer's saved leaf checks."""
    record = None
    if ObjectId.is_valid(diagnosis_id):
        record = await db.disease_diagnoses.find_one({"_id": ObjectId(diagnosis_id), "user_id": current_user["id"]})
    if not record:
        raise HTTPException(status_code=404, detail="This leaf check was not found.")
    return _pdf(record, current_user, lang, f"KrishiMitra-{diagnosis_id[-6:]}")


@router.get("/sample/pdf")
async def sample_pdf(lang: Lang = Query("hi")):
    """Example report."""
    data = disease_detector._result(
        "Soybean___Yellow_Mosaic_Virus", "Soybean", "colour",
        leaf_analysis={"leaf_share": 0.8, "green": 0.58, "yellow": 0.36, "brown": 0.06}, created_at=datetime.utcnow(),
    )
    farmer = {"name": "नमूना किसान" if lang == "hi" else "Sample Farmer", "village": "Sanwer", "district": "Indore", "land_area_acres": 4.5}
    return _pdf(data, farmer, lang, "KrishiMitra-sample-report")
