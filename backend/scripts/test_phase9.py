"""
KrishiMitra AI - Phase 9 Integration Test Suite
Tests Meta WhatsApp Cloud API Webhook, Security Signature & Message Simulator
"""

import sys
import os
import asyncio

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import database
from httpx import AsyncClient, ASGITransport
from app.main import app

async def run_phase9_tests():
    print("=" * 70)
    print(" KRISHIMITRA AI - PHASE 9 WHATSAPP CLOUD API TEST SUITE")
    print("=" * 70)

    await database.connect()
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:

        # -------------------------------------------------------------
        # Test 1: WhatsApp Status & Configuration Endpoint
        # -------------------------------------------------------------
        print("\n[Test 1] Testing GET /api/whatsapp/status...")
        status_res = await client.get("/api/whatsapp/status")
        assert status_res.status_code == 200
        st_data = status_res.json()
        assert "capabilities" in st_data
        assert "webhook_url" in st_data
        print(f"  -> Live Connected: {st_data['is_live_connected']}")
        print(f"  -> Demo Mode: {st_data['demo_mode']}")
        print(f"  -> Capabilities: {len(st_data['capabilities'])} active handlers")
        print("  PASS: Status endpoint operational.")

        # -------------------------------------------------------------
        # Test 2: Meta Webhook Hub Challenge Handshake
        # -------------------------------------------------------------
        print("\n[Test 2] Testing Meta Webhook Hub Verification (GET /api/whatsapp/webhook)...")
        token = "krishimitra-webhook-secret-token"
        challenge = "CHALLENGE_CODE_12345"

        # Valid challenge test
        valid_url = f"/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token={token}&hub.challenge={challenge}"
        res_hub = await client.get(valid_url)
        assert res_hub.status_code == 200
        assert res_hub.text == challenge, f"Challenge mismatch: {res_hub.text}"
        print(f"  -> Valid Challenge Passed (Returned: {res_hub.text})")

        # Invalid token test (should return 403 Forbidden)
        invalid_url = f"/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=WRONG_TOKEN&hub.challenge={challenge}"
        res_invalid = await client.get(invalid_url)
        assert res_invalid.status_code == 403
        print(f"  -> Invalid Token Blocked Correctly (HTTP 403)")
        print("  PASS: Meta Hub handshake verified.")

        # -------------------------------------------------------------
        # Test 3: WhatsApp Interactive Simulator
        # -------------------------------------------------------------
        print("\n[Test 3] Testing POST /api/whatsapp/simulate...")
        sim_payload = {
            "phone_number": "+919826012345",
            "message": "सोयाबीन की पत्तियों में पीलापन आ रहा है, सफेद मक्खी भी है"
        }
        res_sim = await client.post("/api/whatsapp/simulate", json=sim_payload)
        assert res_sim.status_code == 200
        sim_data = res_sim.json()
        assert "कृषिमित्र AI" in sim_data["whatsapp_reply"]
        assert "1800-180-1551" in sim_data["whatsapp_reply"]
        print(f"  -> Inbound Farmer Phone: {sim_data['farmer_phone']}")
        print(f"  -> WhatsApp Reply Header:\n     {sim_data['whatsapp_reply'][:180]}...")
        print("  PASS: WhatsApp Interactive Simulator verified.")

        # -------------------------------------------------------------
        # Test 4: Inbound Webhook Payload Processing (POST /api/whatsapp/webhook)
        # -------------------------------------------------------------
        print("\n[Test 4] Testing Inbound Meta Cloud API Webhook Event (POST /api/whatsapp/webhook)...")
        mock_meta_webhook_body = {
            "object": "whatsapp_business_account",
            "entry": [
                {
                    "id": "WHATSAPP_BUSINESS_ACCOUNT_ID",
                    "changes": [
                        {
                            "value": {
                                "messaging_product": "whatsapp",
                                "metadata": {"display_phone_number": "1234567890", "phone_number_id": "PHONE_ID"},
                                "contacts": [{"profile": {"name": "Ramesh Farmer"}, "wa_id": "919826012345"}],
                                "messages": [
                                    {
                                        "from": "919826012345",
                                        "id": "wamid.HBgLMTE...",
                                        "timestamp": "1700000000",
                                        "text": {"body": "गेहूं में पहली सिंचाई कब करें?"},
                                        "type": "text"
                                    }
                                ]
                            },
                            "field": "messages"
                        }
                    ]
                }
            ]
        }
        res_webhook = await client.post("/api/whatsapp/webhook", json=mock_meta_webhook_body)
        assert res_webhook.status_code == 200
        assert res_webhook.json()["status"] == "success"
        print("  -> Inbound Meta message processed & auto-replied.")
        print("  PASS: Inbound webhook handling verified.")

    await database.disconnect()
    print("\n" + "=" * 70)
    print(" ALL 4 PHASE 9 TESTS PASSED (100% SUCCESS)")
    print("=" * 70)


if __name__ == "__main__":
    asyncio.run(run_phase9_tests())
