"""
KrishiMitra AI - Analytics, Yield Prediction, Mandi Rates & Weather Routes
"""

from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Query, HTTPException, status
from pydantic import BaseModel, Field

from app.services.yield_predictor import yield_predictor
from app.services.mandi_service import mandi_service
from app.services.weather_service import weather_service

router = APIRouter(tags=["Yield, Mandi & Weather Analytics"])


class YieldPredictRequest(BaseModel):
    crop: str = Field(default="Soybean", description="Crop name: Soybean, Wheat, Gram, Corn, Mustard, Cotton")
    soil_type: str = Field(default="Deep Black Cotton Soil", description="Soil classification")
    irrigation_type: str = Field(default="Full Irrigation (Tubewell/Canal)", description="Irrigation infrastructure")
    nitrogen: float = Field(default=260.0, description="Soil Nitrogen (kg/ha)")
    phosphorus: float = Field(default=22.0, description="Soil Phosphorus (kg/ha)")
    potassium: float = Field(default=310.0, description="Soil Potassium (kg/ha)")
    soil_ph: float = Field(default=7.3, description="Soil pH value")
    land_area_acres: float = Field(default=4.5, description="Cultivated land area in acres")
    rainfall_mm: float = Field(default=850.0, description="Seasonal rainfall in mm")


@router.post("/yield/predict")
def predict_crop_yield(req: YieldPredictRequest):
    """
    Predicts expected crop yield in quintals per acre and total projected revenue
    using trained Random Forest ML Regressor (R2: 0.964).
    """
    result = yield_predictor.predict(
        crop=req.crop,
        soil_type=req.soil_type,
        irrigation_type=req.irrigation_type,
        nitrogen=req.nitrogen,
        phosphorus=req.phosphorus,
        potassium=req.potassium,
        soil_ph=req.soil_ph,
        land_area_acres=req.land_area_acres,
        rainfall_mm=req.rainfall_mm
    )
    return result


@router.get("/mandi/prices")
def get_mandi_prices(
    crop: Optional[str] = Query(default=None, description="Filter by crop name"),
    district: Optional[str] = Query(default=None, description="Filter by MP district")
):
    """
    Fetches live / AGMARKNET aligned APMC Mandi rates for major Madhya Pradesh markets.
    """
    prices = mandi_service.get_prices(crop=crop, district=district)
    return {"count": len(prices), "prices": prices}


@router.get("/mandi/trends")
def get_mandi_price_trends(
    crop: str = Query(default="Soybean", description="Crop name for historical chart"),
    days: int = Query(default=15, le=30, description="Number of historical days")
):
    """
    Returns time-series price data for Recharts line chart visualization.
    """
    trends = mandi_service.get_history(crop=crop, days=days)
    return {"crop": crop, "days": days, "trends": trends}


@router.get("/weather/forecast")
async def get_weather_forecast(
    city: str = Query(default="Indore", description="Target city or district in MP"),
    lat: float = Query(default=22.7196, description="Latitude"),
    lon: float = Query(default=75.8577, description="Longitude")
):
    """
    Returns 5-day weather forecast with dedicated agricultural spraying and irrigation advisory.
    """
    forecast = await weather_service.get_forecast(lat=lat, lon=lon, city=city)
    return forecast
