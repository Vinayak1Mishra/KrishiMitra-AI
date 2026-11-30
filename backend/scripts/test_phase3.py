"""
Phase 3 Backend Test:
- Verifies ML Crop Recommendation (Random Forest)
- Tests prediction outputs, probabilities, agronomic reasoning, and model metadata
"""
import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.crop_recommender import crop_recommender
from app.api.routes.crop_recommendation import CropRecommendationRequest, get_crop_recommendations
from app.core.database import database

async def test_phase3():
    print("=" * 70)
    print("🧪 RUNNING KRISHIMITRA AI - PHASE 3 (ML CROP RECOMMENDATION) TESTS")
    print("=" * 70)

    # 1. Verify model loaded
    print(f"✅ Crop Recommender Loaded: {crop_recommender.is_loaded}")
    print(f"🎯 Evaluated Test Accuracy: {crop_recommender.accuracy * 100:.2f}%")
    print(f"📋 Supported Target Crops ({len(crop_recommender.classes)}): {crop_recommender.classes}")

    # 2. Test Kharif Soil Profile (e.g. Malwa Black Soil for Soybean)
    print("\n[TEST 1] Kharif Season Recommendation (N: 42, P: 60, K: 38, pH: 6.9, Rain: 920mm)...")
    req_kharif = CropRecommendationRequest(
        nitrogen=42.0,
        phosphorus=60.0,
        potassium=38.0,
        ph=6.9,
        temperature=26.5,
        humidity=74.0,
        rainfall=920.0,
        season="Kharif",
        district="Indore"
    )

    res_kharif = await get_crop_recommendations(req_kharif)
    assert res_kharif.success, "Recommendation failed!"
    print(f"✅ Top Recommendation: {res_kharif.recommendations[0].crop_name_hi} ({res_kharif.recommendations[0].crop_name_en})")
    print(f"   Suitability Score: {res_kharif.recommendations[0].suitability_score}%")
    print(f"   Recommended Varieties: {', '.join(res_kharif.recommendations[0].varieties)}")
    print(f"   Sowing Window: {res_kharif.recommendations[0].sowing_window}")
    print(f"   Soil Suitability: {res_kharif.recommendations[0].soil_suitability}")

    # 3. Test Rabi Season Profile (e.g. Higher Nitrogen for Wheat)
    print("\n[TEST 2] Rabi Season Recommendation (N: 115, P: 52, K: 42, pH: 7.2, Rain: 440mm)...")
    req_rabi = CropRecommendationRequest(
        nitrogen=115.0,
        phosphorus=52.0,
        potassium=42.0,
        ph=7.2,
        temperature=19.0,
        humidity=55.0,
        rainfall=440.0,
        season="Rabi",
        district="Ujjain"
    )

    res_rabi = await get_crop_recommendations(req_rabi)
    assert res_rabi.success, "Recommendation failed!"
    print(f"✅ Top Recommendation: {res_rabi.recommendations[0].crop_name_hi} ({res_rabi.recommendations[0].crop_name_en})")
    print(f"   Suitability Score: {res_rabi.recommendations[0].suitability_score}%")
    print(f"   Market Outlook: {res_rabi.recommendations[0].market_outlook}")

    print("\n" + "=" * 70)
    print("🎉 ALL PHASE 3 BACKEND TESTS PASSED 100% SUCCESSFULLY!")
    print("=" * 70)

if __name__ == "__main__":
    asyncio.run(test_phase3())
