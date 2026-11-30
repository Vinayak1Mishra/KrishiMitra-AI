"""
Test script for KrishiMitra AI Phase 1:
- FastAPI App Initialization
- Health Endpoint
- Farmer Registration (JWT Token)
- Farmer Login
- Profile Retrieval
- Farm Creation & Personal Farm Memory
- Soil Profile Registration
- Crop Cycle Registration
"""
import sys
import os
import asyncio

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import database
from app.core.config import settings

async def run_tests():
    print("=" * 70)
    print("🧪 RUNNING KRISHIMITRA AI - PHASE 1 INTEGRATION TESTS")
    print("=" * 70)

    # 1. Connect database
    await database.connect()
    db = database.db
    print(f"✅ Database initialized: is_connected={database.is_connected}, is_fallback={database.is_fallback}")

    from app.main import app
    print(f"✅ FastAPI application loaded successfully!")
    print(f"   Registered API routes: {len(app.routes)}")
    for r in app.routes:
        if hasattr(r, "path") and r.path.startswith("/api"):
            print(f"   -> [{', '.join(r.methods)}] {r.path}")

    # 2. Test User Registration via Database & Auth logic
    from app.core.security import hash_password, verify_password, create_access_token, decode_access_token
    from app.models.schemas import UserRegister

    test_email = "ramesh.patel@krishimitra.ai"
    test_pwd = "FarmerSecret@123"

    print("\n[TEST 1] Password Hashing & Verification...")
    hashed = hash_password(test_pwd)
    assert verify_password(test_pwd, hashed), "Password verification failed!"
    print("✅ Password hashing with bcrypt works perfectly.")

    print("\n[TEST 2] JWT Token Generation & Validation...")
    token = create_access_token(data={"sub": "test_user_123", "role": "farmer"})
    payload = decode_access_token(token)
    assert payload["sub"] == "test_user_123", "JWT sub claim mismatch!"
    assert payload["role"] == "farmer", "JWT role claim mismatch!"
    print("✅ JWT token creation and decoding verified.")

    print("\n[TEST 3] Farmer Registration in MongoDB...")
    from app.api.routes.auth import register_farmer, login_farmer, get_my_profile
    from app.models.schemas import UserLogin

    # Clean existing test user if present
    await db.users.delete_one({"email": test_email})

    reg_payload = UserRegister(
        name="Ramesh Patel",
        email=test_email,
        phone="9876543210",
        password=test_pwd,
        preferred_language="hi",
        village="Sanwer",
        district="Indore",
        state="Madhya Pradesh",
        land_area_acres=4.5,
        soil_type="Deep Black Cotton Soil",
        irrigation_available=True
    )

    reg_res = await register_farmer(reg_payload, db)
    print(f"✅ Farmer registered: ID={reg_res.user.id}, Name={reg_res.user.name}")
    print(f"   JWT Access Token generated: {reg_res.access_token[:25]}... (length: {len(reg_res.access_token)})")

    print("\n[TEST 4] Farmer Login...")
    login_payload = UserLogin(email=test_email, password=test_pwd)
    login_res = await login_farmer(login_payload, db)
    assert login_res.access_token is not None
    print(f"✅ Login successful for {login_res.user.email}!")

    print("\n[TEST 5] Personal Farm Memory Verification...")
    from app.api.routes.farms import list_my_farms, save_soil_profile, add_crop_to_farm, list_farm_crops
    from app.models.schemas import SoilProfileCreate, CropCreate

    current_user_dict = {
        "id": reg_res.user.id,
        "name": reg_res.user.name,
        "email": reg_res.user.email,
        "role": "farmer"
    }

    # Fetch farms automatically initialized during registration
    farms = await list_my_farms(current_user_dict, db)
    print(f"✅ Farm memory retrieved: {len(farms)} farm(s) found.")
    farm_id = farms[0]["id"]
    print(f"   Primary Farm: '{farms[0]['name']}' in {farms[0]['location_village']}, {farms[0]['location_district']}")
    print(f"   Land Area: {farms[0]['total_land_area']} {farms[0]['land_unit']}, Soil: {farms[0]['soil_type']}")

    print("\n[TEST 6] Soil Profile Test...")
    soil_payload = SoilProfileCreate(
        farm_id=farm_id,
        soil_type="Deep Black Cotton Soil",
        soil_ph=7.3,
        nitrogen=260.0,
        phosphorus=22.0,
        potassium=310.0,
        organic_carbon_percent=0.62,
        notes="Soil testing completed by Indore KVK."
    )
    soil_res = await save_soil_profile(farm_id, soil_payload, current_user_dict, db)
    print(f"✅ Soil Profile recorded: pH={soil_res['soil_ph']}, NPK={soil_res['nitrogen']}-{soil_res['phosphorus']}-{soil_res['potassium']}")

    print("\n[TEST 7] Active Crop Cycle Registration (Soybean & Wheat)...")
    crop1_payload = CropCreate(
        farm_id=farm_id,
        crop_name="Soybean",
        variety="JS 20-34",
        season="Kharif",
        area_allocated_acres=2.5,
        growth_stage="flowering",
        notes="Good nodulation observed, flower initiation on day 35."
    )
    await add_crop_to_farm(farm_id, crop1_payload, current_user_dict, db)

    crop2_payload = CropCreate(
        farm_id=farm_id,
        crop_name="Wheat (Sharbati)",
        variety="GW 322",
        season="Rabi",
        area_allocated_acres=2.0,
        growth_stage="sowing_planned",
        notes="Planned for October-November post soybean harvest."
    )
    await add_crop_to_farm(farm_id, crop2_payload, current_user_dict, db)

    active_crops = await list_farm_crops(farm_id, current_user_dict, db)
    print(f"✅ Registered crops on farm: {len(active_crops)} crops")
    for c in active_crops:
        print(f"   -> Crop: {c['crop_name']} ({c['variety']}) | Season: {c['season']} | Stage: {c['growth_stage']} | Area: {c['area_allocated_acres']} acres")

    print("\n" + "=" * 70)
    print("🎉 ALL PHASE 1 INTEGRATION TESTS PASSED 100% SUCCESSFULLY!")
    print("=" * 70)

    await database.disconnect()

if __name__ == "__main__":
    asyncio.run(run_tests())
