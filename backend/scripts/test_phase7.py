"""
KrishiMitra AI - Phase 7 Integration Test Suite
Tests ReportLab PDF Action Report Generation and API Streaming
"""

import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import database
from app.services.pdf_report import pdf_report_service
from httpx import AsyncClient, ASGITransport
from app.main import app

async def run_phase7_tests():
    print("=" * 70)
    print(" KRISHIMITRA AI - PHASE 7 PDF ACTION REPORTS TEST SUITE")
    print("=" * 70)

    await database.connect()
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:

        # -------------------------------------------------------------
        # Test 1: Direct Service PDF Generation
        # -------------------------------------------------------------
        print("\n[Test 1] Testing PDFReportService.generate_diagnosis_pdf directly...")
        mock_diag = {
            "id": "DIAG-TEST-777",
            "crop": "Soybean",
            "disease_name_en": "Soybean Yellow Mosaic Virus",
            "disease_name_hi": "सोयाबीन पीला मोज़ेक वायरस",
            "health_status": "Diseased",
            "confidence": 0.94,
            "symptoms": "Yellow mosaic patches on leaves, stunted plant height.",
            "organic_treatment": ["Neem Oil 1500ppm @ 5ml/L", "Yellow sticky traps 12/acre"],
            "chemical_treatment": ["Thiamethoxam 25% WG @ 40g/acre in 150L water"],
            "prevention": ["Crop rotation with wheat/chana", "Sow certified resistant seeds"]
        }
        mock_farmer = {
            "name": "Ramesh Patel",
            "village": "Sanwer",
            "district": "Indore",
            "land_area_acres": 4.5,
            "soil_type": "Deep Black Cotton Soil"
        }

        pdf_bytes = pdf_report_service.generate_diagnosis_pdf(mock_diag, mock_farmer)
        assert isinstance(pdf_bytes, bytes), "PDF generator did not return bytes"
        assert pdf_bytes.startswith(b"%PDF-"), "Invalid PDF header magic bytes"
        assert len(pdf_bytes) > 2000, f"Generated PDF unexpectedly small: {len(pdf_bytes)} bytes"
        print(f"  -> Generated PDF size: {len(pdf_bytes):,} bytes.")
        print(f"  -> PDF Header Magic: {pdf_bytes[:8]}")
        print("  PASS: PDF generation service validated.")

        # -------------------------------------------------------------
        # Test 2: Sample Action Report API
        # -------------------------------------------------------------
        print("\n[Test 2] Testing GET /api/reports/sample/pdf...")
        res_sample = await client.get("/api/reports/sample/pdf")
        assert res_sample.status_code == 200, f"Sample report failed: {res_sample.status_code}"
        assert res_sample.headers["content-type"] == "application/pdf"
        assert "attachment" in res_sample.headers.get("content-disposition", "")
        assert res_sample.content.startswith(b"%PDF-")
        print(f"  -> Content-Type: {res_sample.headers['content-type']}")
        print(f"  -> Content-Disposition: {res_sample.headers['content-disposition']}")
        print(f"  -> Downloaded PDF Size: {len(res_sample.content):,} bytes")
        print("  PASS: Sample report endpoint verified.")

        # -------------------------------------------------------------
        # Test 3: Diagnosis-Specific Action Report API
        # -------------------------------------------------------------
        print("\n[Test 3] Testing GET /api/reports/diagnosis/{id}/pdf...")
        res_diag = await client.get("/api/reports/diagnosis/DIAG-999000/pdf")
        assert res_diag.status_code == 200, f"Diagnosis report failed: {res_diag.status_code}"
        assert res_diag.headers["content-type"] == "application/pdf"
        assert res_diag.content.startswith(b"%PDF-")
        print(f"  -> Streamed Diagnosis PDF: {len(res_diag.content):,} bytes")
        print("  PASS: Diagnosis-specific report endpoint verified.")

        # -------------------------------------------------------------
        # Test 4: Save Verification PDF to Disk for Visual Inspection
        # -------------------------------------------------------------
        print("\n[Test 4] Saving sample generated PDF to disk...")
        out_dir = os.path.join(os.path.dirname(__file__), "..", "data", "uploads")
        os.makedirs(out_dir, exist_ok=True)
        out_path = os.path.join(out_dir, "sample_action_card_verified.pdf")
        with open(out_path, "wb") as f:
            f.write(res_sample.content)
        assert os.path.exists(out_path) and os.path.getsize(out_path) > 2000
        print(f"  -> Saved inspection PDF: {out_path} ({os.path.getsize(out_path):,} bytes)")
        print("  PASS: PDF write-to-disk verified.")

    await database.disconnect()
    print("\n" + "=" * 70)
    print(" ALL 4 PHASE 7 TESTS PASSED (100% SUCCESS)")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(run_phase7_tests())
