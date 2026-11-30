import asyncio
import io
import os
import sys
from PIL import Image, ImageDraw

# Ensure backend root is in Python path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import httpx
from app.main import app


def create_synthetic_produce_image() -> io.BytesIO:
    """Create a 400x400 image with 3 red tomatoes and 1 green tomato for verification."""
    img = Image.new("RGB", (400, 400), color=(240, 245, 240))
    draw = ImageDraw.Draw(img)

    # Draw 3 red produce circles (ripe tomatoes)
    draw.ellipse([50, 60, 160, 170], fill=(210, 40, 35), outline=(160, 20, 20), width=3)
    draw.ellipse([220, 70, 330, 180], fill=(225, 45, 40), outline=(160, 20, 20), width=3)
    draw.ellipse([90, 220, 200, 330], fill=(230, 50, 42), outline=(160, 20, 20), width=3)

    # Draw 1 green produce circle (unripe tomato)
    draw.ellipse([230, 230, 330, 330], fill=(45, 170, 60), outline=(30, 120, 40), width=3)

    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=95)
    buf.seek(0)
    return buf


async def run_phase11_tests():
    print("======================================================================")
    print("🧪 RUNNING KRISHIMITRA AI - PHASE 11 INTEGRATION TESTS")
    print("   (YOLOv8 Produce Detection, Fruit Counting & Ripeness Profiler)")
    print("======================================================================")

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
        # 1. Supported crops endpoint
        print("\n[TEST 1] Testing Supported Produce List...")
        res = await client.get("/api/produce/supported-crops")
        assert res.status_code == 200, f"Expected 200, got {res.status_code}"
        data = res.json()
        assert data["status"] == "success"
        crops = data["supported_crops"]
        keys = [c["key"] for c in crops]
        print(f"  -> Supported Crops ({len(crops)}): {', '.join(keys)}")
        assert "tomato" in keys
        assert "apple" in keys
        assert "orange" in keys
        assert "corn" in keys
        print("  ✅ TEST 1 PASSED: Supported produce specifications verified.")

        # 2. Instant sample scan endpoint
        print("\n[TEST 2] Testing Instant Sample Scan Endpoint...")
        sample_res = await client.get("/api/produce/sample")
        assert sample_res.status_code == 200
        sample_data = sample_res.json()["data"]
        assert sample_data["total_count"] == 8
        assert sample_data["estimated_weight_kg"] > 0
        assert sample_data["estimated_market_value_inr"] > 0
        print(f"  -> Sample Scan: {sample_data['total_count']} {sample_data['crop_name_en']} | Est Weight: {sample_data['estimated_weight_kg']} kg | Value: ₹{sample_data['estimated_market_value_inr']}")
        print("  ✅ TEST 2 PASSED: Sample scan verified.")

        # 3. Real produce detection & counting with synthetic image
        print("\n[TEST 3] Testing Produce Detection with Synthetic Image...")
        img_buf = create_synthetic_produce_image()
        files = {"file": ("tomatoes_field.jpg", img_buf, "image/jpeg")}
        form_data = {"crop_hint": "tomato"}

        det_res = await client.post("/api/produce/detect", files=files, data=form_data)
        assert det_res.status_code == 200, f"Detect failed: {det_res.text}"
        det_data = det_res.json()["data"]

        total_cnt = det_data["total_count"]
        ripe_cnt = det_data["maturity_breakdown"]["ripe"]
        unripe_cnt = det_data["maturity_breakdown"]["unripe"]
        weight_kg = det_data["estimated_weight_kg"]
        val_inr = det_data["estimated_market_value_inr"]
        readiness = det_data["harvest_readiness_pct"]
        annotated_url = det_data["annotated_image_url"]

        print(f"  -> Detected Total Count: {total_cnt} items")
        print(f"  -> Maturity Breakdown: Ripe={ripe_cnt}, Turning={det_data['maturity_breakdown']['turning']}, Unripe={unripe_cnt}")
        print(f"  -> Harvest Readiness: {readiness}%")
        print(f"  -> Estimated Cluster Weight: {weight_kg} kg")
        print(f"  -> Estimated Market Revenue: ₹{val_inr} (@ ₹{det_data['mandi_rate_per_kg']}/kg)")
        print(f"  -> Annotated Image URL: {annotated_url}")
        print(f"  -> Hindi Advisory: {det_data['advisory_hi']}")

        assert total_cnt > 0
        assert weight_kg > 0
        assert val_inr > 0
        assert annotated_url.startswith("/uploads/")
        assert len(det_data["detections"]) > 0
        print("  ✅ TEST 3 PASSED: Produce detection, counting, and yield estimation active.")

        # 4. Admin telemetry verification
        print("\n[TEST 4] Testing Admin Telemetry Integration...")
        admin_res = await client.get("/api/admin/stats")
        assert admin_res.status_code == 200
        admin_data = admin_res.json()
        assert "produce_counting" in admin_data["models"]
        prod_model = admin_data["models"]["produce_counting"]
        print(f"  -> Registered Model: {prod_model['algorithm']}")
        print(f"  -> Ripeness Engine: {prod_model['ripeness_analysis']}")
        print(f"  -> Active Status: {prod_model['is_active']}")
        print("  ✅ TEST 4 PASSED: Produce counting registered in central telemetry.")

    print("\n======================================================================")
    print(" 🎉 ALL 4 PHASE 11 INTEGRATION TESTS PASSED (100% SUCCESS)!")
    print("======================================================================\n")


if __name__ == "__main__":
    asyncio.run(run_phase11_tests())
