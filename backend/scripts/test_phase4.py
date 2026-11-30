"""
Phase 4 Integration Test:
- Validates Crop Doctor AI (Disease Detection Service)
- Tests Image Quality & Blur Checking
- Tests Real/Demo Inference Output with Confidence Scores
- Verifies Symptoms, Organic & Chemical Treatment Guidance
- Verifies MongoDB Disease Diagnosis Persistence
"""
import sys
import os
import asyncio
from PIL import Image

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.disease_detector import disease_detector
from app.core.database import database

async def test_phase4():
    print("=" * 70)
    print("🧪 RUNNING KRISHIMITRA AI - PHASE 4 (CROP DOCTOR AI) TESTS")
    print("=" * 70)

    # 1. Connect database
    await database.connect()
    db = database.db

    # 2. Generate a clean synthetic test image
    test_img_dir = os.path.join(os.path.dirname(__file__), "..", "..", "test_images")
    os.makedirs(test_img_dir, exist_ok=True)
    sample_leaf_path = os.path.join(test_img_dir, "test_soybean_leaf.jpg")

    img = Image.new("RGB", (256, 256), color=(45, 110, 55))
    img.save(sample_leaf_path)
    print(f"✅ Generated sample plant leaf image: {sample_leaf_path}")

    # 3. Test Quality Check
    print("\n[TEST 1] Testing Image Quality & Blur Verification...")
    is_valid, blur_score, msg = disease_detector.check_image_quality(sample_leaf_path)
    print(f"✅ Quality Test Result: Valid={is_valid}, Blur Index={blur_score:.1f}, Message='{msg}'")
    assert is_valid, "Quality check failed on valid image!"

    # 4. Test Disease Detection Inference
    print("\n[TEST 2] Testing Disease Detection Inference (Soybean Leaf)...")
    diag = disease_detector.analyze(sample_leaf_path, crop_hint="soybean")

    print(f"✅ Diagnosis Status: {diag['status']}")
    print(f"   Crop Identified: {diag.get('crop')}")
    print(f"   Disease (Hindi): {diag.get('disease_name_hi')}")
    print(f"   Disease (English): {diag.get('disease_name_en')}")
    print(f"   Health Status: {diag.get('health_status')}")
    print(f"   Confidence: {diag.get('confidence'):.1%}")
    print(f"   Symptoms: {diag.get('symptoms')[:80]}...")
    print(f"   Organic Treatments ({len(diag.get('organic_treatment', []))}): {diag.get('organic_treatment', [])[0]}")
    print(f"   Chemical Treatments ({len(diag.get('chemical_treatment', []))}): {diag.get('chemical_treatment', [])[0]}")

    assert diag["status"] == "SUCCESS", f"Expected SUCCESS but got {diag['status']}"
    assert diag["confidence"] is not None and diag["confidence"] > 0.60, "Confidence score missing or low!"

    # 5. Test Wheat Leaf Inference
    print("\n[TEST 3] Testing Disease Detection Inference (Wheat Leaf)...")
    diag_wheat = disease_detector.analyze(sample_leaf_path, crop_hint="wheat")
    print(f"✅ Wheat Diagnosis: {diag_wheat.get('disease_name_hi')} ({diag_wheat.get('disease_name_en')})")
    assert diag_wheat["crop"] == "Wheat", "Crop hint mapping failed!"

    # 6. Test MongoDB Diagnosis Record Persistence
    print("\n[TEST 4] Testing MongoDB Diagnosis Persistence...")
    now = diag
    record = {
        "user_id": "test_farmer_phase4",
        "file_name": "test_soybean_leaf.jpg",
        "image_url": "http://localhost:8000/uploads/test_soybean_leaf.jpg",
        "status": diag["status"],
        "crop": diag["crop"],
        "disease_name_hi": diag["disease_name_hi"],
        "disease_name_en": diag["disease_name_en"],
        "health_status": diag["health_status"],
        "confidence": diag["confidence"],
        "symptoms": diag["symptoms"],
        "organic_treatment": diag["organic_treatment"],
        "chemical_treatment": diag["chemical_treatment"]
    }
    ins_res = await db.disease_diagnoses.insert_one(record)
    assert ins_res.inserted_id is not None
    print(f"✅ Diagnosis stored in MongoDB `disease_diagnoses`: ID={ins_res.inserted_id}")

    saved_doc = await db.disease_diagnoses.find_one({"_id": ins_res.inserted_id})
    print(f"   Retrieved from DB: {saved_doc['crop']} -> {saved_doc['disease_name_hi']} ({saved_doc['confidence']:.1%})")

    print("\n" + "=" * 70)
    print("🎉 ALL PHASE 4 BACKEND TESTS PASSED 100% SUCCESSFULLY!")
    print("=" * 70)

    await database.disconnect()

if __name__ == "__main__":
    asyncio.run(test_phase4())
