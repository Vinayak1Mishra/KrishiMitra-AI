"""
KrishiMitra AI - Phase 8 Integration Test Suite
Tests Yield Prediction ML Model, Mandi Price Intelligence & Weather Advisory
"""

import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import database
from app.services.yield_predictor import yield_predictor
from httpx import AsyncClient, ASGITransport
from app.main import app

async def run_phase8_tests():
    print("=" * 70)
    print(" KRISHIMITRA AI - PHASE 8 YIELD, MANDI & WEATHER TEST SUITE")
    print("=" * 70)

    await database.connect()
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:

        # -------------------------------------------------------------
        # Test 1: Yield Predictor Service Directly
        # -------------------------------------------------------------
        print("\n[Test 1] Testing Yield Predictor (RandomForestRegressor)...")
        soy_yield = yield_predictor.predict(
            crop="Soybean",
            soil_type="Deep Black Cotton Soil",
            irrigation_type="Full Irrigation (Tubewell/Canal)",
            nitrogen=260.0,
            phosphorus=22.0,
            potassium=310.0,
            soil_ph=7.3,
            land_area_acres=4.5,
            rainfall_mm=850.0
        )
        assert soy_yield["crop"] == "Soybean"
        assert 6.0 <= soy_yield["yield_per_acre_quintals"] <= 16.0, f"Unexpected soybean yield: {soy_yield['yield_per_acre_quintals']}"
        assert soy_yield["total_production_quintals"] > 0
        assert soy_yield["market_projection"]["expected_revenue_inr"] > 50000
        print(f"  -> Soybean Yield: {soy_yield['yield_per_acre_quintals']} q/acre (Total: {soy_yield['total_production_quintals']} q on 4.5 acres)")
        print(f"  -> Projected Revenue: ₹{soy_yield['market_projection']['expected_revenue_inr']:,} (MSP: ₹{soy_yield['market_projection']['mandi_rate_per_quintal']}/q)")
        print(f"  -> Model R2: {soy_yield['model_metadata']['accuracy_r2']}")
        print("  PASS: Yield predictor direct evaluation passed.")

        # -------------------------------------------------------------
        # Test 2: POST /api/yield/predict HTTP Endpoint
        # -------------------------------------------------------------
        print("\n[Test 2] Testing POST /api/yield/predict (Wheat)...")
        wheat_req = {
            "crop": "Wheat",
            "soil_type": "Deep Black Cotton Soil",
            "irrigation_type": "Full Irrigation (Tubewell/Canal)",
            "nitrogen": 120.0,
            "phosphorus": 60.0,
            "potassium": 40.0,
            "soil_ph": 7.4,
            "land_area_acres": 2.5
        }
        resp_yield = await client.post("/api/yield/predict", json=wheat_req)
        assert resp_yield.status_code == 200, f"Yield predict failed: {resp_yield.text}"
        y_data = resp_yield.json()
        assert y_data["crop"] == "Wheat"
        assert 16.0 <= y_data["yield_per_acre_quintals"] <= 32.0
        print(f"  -> Wheat Yield: {y_data['yield_per_acre_quintals']} q/acre")
        print(f"  -> Total Production: {y_data['total_production_quintals']} quintals on 2.5 acres")
        print("  PASS: Yield prediction API passed.")

        # -------------------------------------------------------------
        # Test 3: Mandi Rates & Trends APIs
        # -------------------------------------------------------------
        print("\n[Test 3] Testing GET /api/mandi/prices and /api/mandi/trends...")
        mandi_res = await client.get("/api/mandi/prices")
        assert mandi_res.status_code == 200
        mandi_data = mandi_res.json()
        assert mandi_data["count"] >= 5, "Missing mandi rates"
        top_rate = mandi_data["prices"][0]
        print(f"  -> Mandi: {top_rate['mandi']}")
        print(f"  -> Crop: {top_rate['crop_en']}, Modal Rate: ₹{top_rate['modal_price']}/qtl")
        print(f"  -> Action: {top_rate['best_action']}")

        trends_res = await client.get("/api/mandi/trends?crop=Soybean&days=15")
        assert trends_res.status_code == 200
        t_data = trends_res.json()
        assert len(t_data["trends"]) == 15, "Trends series length mismatch"
        print(f"  -> 15-day trend points verified for {t_data['crop']}.")
        print("  PASS: Mandi price intelligence endpoints verified.")

        # -------------------------------------------------------------
        # Test 4: Weather & Spray Advisory API
        # -------------------------------------------------------------
        print("\n[Test 4] Testing GET /api/weather/forecast (Indore)...")
        w_res = await client.get("/api/weather/forecast?city=Indore")
        assert w_res.status_code == 200
        w_data = w_res.json()
        assert "current" in w_data
        assert "spray_advisory" in w_data
        assert len(w_data.get("daily_forecast", [])) == 5
        print(f"  -> Temperature: {w_data['current']['temperature']}°C, Condition: {w_data['current']['condition_hi']}")
        print(f"  -> Spray Advisory: {w_data['spray_advisory']['status']} ({w_data['spray_advisory']['advice_hi'][:60]}...)")
        print(f"  -> Best Window: {w_data['spray_advisory']['best_window']}")
        print("  PASS: Weather advisory endpoint verified.")

    await database.disconnect()
    print("\n" + "=" * 70)
    print(" ALL 4 PHASE 8 TESTS PASSED (100% SUCCESS)")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(run_phase8_tests())
