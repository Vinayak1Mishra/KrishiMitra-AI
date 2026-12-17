from typing import Literal, Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel, Field, ConfigDict

from app.core.database import get_database
from app.services.crop_recommender import crop_recommender

router = APIRouter(prefix="/crops", tags=["Smart Crop Recommendation (ML)"])

class CropRecommendationRequest(BaseModel):
    nitrogen: Optional[float] = Field(None, ge=0, le=1000, description="Nitrogen (kg/ha)")
    phosphorus: Optional[float] = Field(None, ge=0, le=200, description="Phosphorus (kg/ha)")
    potassium: Optional[float] = Field(None, ge=0, le=1500, description="Potassium (kg/ha)")
    ph: Optional[float] = Field(None, ge=3.5, le=10.0, description="Soil pH")
    temperature: Optional[float] = Field(None, ge=5.0, le=50.0, description="Avg temperature °C")
    humidity: Optional[float] = Field(None, ge=10.0, le=100.0, description="Relative humidity %")
    rainfall: Optional[float] = Field(None, ge=0, le=3000.0, description="Annual rainfall mm")
    season: Optional[str] = Field("Kharif", description="Kharif, Rabi, Zaid")
    district: Optional[str] = Field("Indore", description="District in Madhya Pradesh")
    units: Literal["soil_card", "model"] = Field("model", description="soil_card: available N/P/K as printed on a Soil Health Card")

class RecommendedCropItem(BaseModel):
    crop_id: str
    crop_name_hi: str
    crop_name_en: str
    season: str
    suitability_score: int
    varieties: List[str]
    sowing_window: str
    seed_rate: str
    irrigation: str
    soil_suitability: str
    market_outlook: str
    sowing_window_en: str
    seed_rate_en: str
    irrigation_en: str
    soil_suitability_en: str
    market_outlook_en: str

class CropRecommendationResponse(BaseModel):
    success: bool = True
    recommendations: List[RecommendedCropItem]
    model_accuracy: float
    data_source: str

    model_config = ConfigDict(protected_namespaces=())

@router.post("/recommend", response_model=CropRecommendationResponse)
async def get_crop_recommendations(
    request: CropRecommendationRequest,
    db = Depends(get_database)
):
    """
    ML-driven crop recommendation engine.
    Random Forest over N, P, K, pH and climate. Training data is simulated from published crop ranges.
    """
    # Use defaults if not provided
    n = request.nitrogen if request.nitrogen is not None else 45.0
    p = request.phosphorus if request.phosphorus is not None else 55.0
    k = request.potassium if request.potassium is not None else 40.0
    ph = request.ph if request.ph is not None else 7.1

    recommendations = crop_recommender.predict(
        nitrogen=n,
        phosphorus=p,
        potassium=k,
        ph=ph,
        temperature=request.temperature,
        humidity=request.humidity,
        rainfall=request.rainfall,
        season=request.season or "Kharif",
        district=request.district or "Indore",
        soil_card_units=request.units == "soil_card"
    )

    return CropRecommendationResponse(
        success=True,
        recommendations=recommendations,
        model_accuracy=round(crop_recommender.accuracy * 100, 2),
        data_source="Random Forest classifier trained on a simulated dataset of 2,160 samples"
    )

@router.get("/model-info")
async def get_model_metadata():
    """Retrieve ML crop recommendation model telemetry."""
    return {
        "model_loaded": crop_recommender.is_loaded,
        "algorithm": "RandomForestClassifier(n_estimators=100, max_depth=12)",
        "accuracy": round(crop_recommender.accuracy * 100, 2),
        "target_crops": crop_recommender.classes,
        "features": crop_recommender.features,
    }
