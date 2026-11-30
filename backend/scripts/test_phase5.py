"""
KrishiMitra AI - Phase 5 Integration Test Suite
Tests AI Farming Assistant, RAG Knowledge Retrieval, and Personal Farm Memory
"""

import sys
import os
import asyncio

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.database import database
from app.services.rag_service import rag_service
from app.services.ai_assistant import ai_assistant_service
from httpx import AsyncClient, ASGITransport
from app.main import app

async def run_phase5_tests():
    print("=" * 70)
    print(" KRISHIMITRA AI - PHASE 5 AI ASSISTANT & RAG TEST SUITE")
    print("=" * 70)

    await database.connect()
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:

        # -------------------------------------------------------------
        # Test 1: RAG Service Retrieval
        # -------------------------------------------------------------
        print("\n[Test 1] Testing Agricultural RAG Service Retrieval...")
        soy_docs = rag_service.retrieve("सोयाबीन की पत्तियां पीली हो रही हैं", top_k=2)
        assert len(soy_docs) > 0, "RAG failed to retrieve document for soybean yellowing"
        top_soy = soy_docs[0]
        print(f"  -> Query: 'सोयाबीन की पत्तियां पीली हो रही हैं'")
        print(f"  -> Retrieved: {top_soy['title_hi']}")
        print(f"  -> Score: {top_soy['score']}, Source: {top_soy['kvk_recommendation']}")
        assert "पीलापन" in top_soy["title_hi"] or "मोज़ेक" in top_soy["title_hi"], "Top document does not match yellowing topic"

        wheat_docs = rag_service.retrieve("wheat irrigation CRI stage", top_k=2)
        assert len(wheat_docs) > 0, "RAG failed to retrieve document for wheat irrigation"
        print(f"  -> Query: 'wheat irrigation CRI stage'")
        print(f"  -> Retrieved: {wheat_docs[0]['title_en']}")
        print("  PASS: RAG knowledge retrieval validated.")

        # -------------------------------------------------------------
        # Test 2: Suggested Prompts API
        # -------------------------------------------------------------
        print("\n[Test 2] Testing GET /api/assistant/suggested-prompts...")
        prompt_res = await client.get("/api/assistant/suggested-prompts")
        assert prompt_res.status_code == 200, f"Suggested prompts returned {prompt_res.status_code}"
        prompt_data = prompt_res.json()
        assert len(prompt_data.get("prompts_hi", [])) >= 4, "Missing Hindi prompt starters"
        assert len(prompt_data.get("prompts_en", [])) >= 4, "Missing English prompt starters"
        print(f"  -> Retrieved {len(prompt_data['prompts_hi'])} Hindi prompts & {len(prompt_data['prompts_en'])} English prompts.")
        print("  PASS: Suggested prompts endpoint operational.")

        # -------------------------------------------------------------
        # Test 3: Context-Aware Chat (Hindi, Farm Memory Injected)
        # -------------------------------------------------------------
        print("\n[Test 3] Testing POST /api/assistant/chat (Hindi + Farm Memory)...")
        chat_req = {
            "message": "सोयाबीन में पीलापन आ रहा है, सफेद मक्खी भी दिख रही है, क्या दवा छिड़कें?",
            "lang": "hi",
            "session_id": "test-session-123"
        }
        res = await client.post("/api/assistant/chat", json=chat_req)
        assert res.status_code == 200, f"Chat failed with status {res.status_code}: {res.text}"
        data = res.json()
        print(f"  -> Provider: {data['provider']}")
        print(f"  -> Farm Memory Active: {data['farm_memory_active']}")
        print(f"  -> Sources Found: {len(data['retrieved_sources'])}")
        print(f"  -> AI Reply Sample: {data['reply'][:140]}...")
        assert "थायोमेथोक्सम" in data["reply"] or "नीम" in data["reply"] or "मोज़ेक" in data["reply"], "Missing key chemical/organic treatment in reply"
        assert data["farm_memory_active"] is True, "Farm memory should be active"
        print("  PASS: Agricultural AI Chat with Farm Memory passed.")

        # -------------------------------------------------------------
        # Test 4: Conversation History & Clearance
        # -------------------------------------------------------------
        print("\n[Test 4] Testing GET & DELETE /api/assistant/history...")
        hist_res = await client.get("/api/assistant/history?session_id=test-session-123")
        assert hist_res.status_code == 200
        hist_data = hist_res.json()
        assert len(hist_data.get("messages", [])) >= 2, "Conversation messages not persisted"
        print(f"  -> Retrieved {len(hist_data['messages'])} conversation messages.")

        del_res = await client.delete("/api/assistant/history?session_id=test-session-123")
        assert del_res.status_code == 200
        print("  PASS: Conversation history retrieval & cleanup operational.")

    await database.disconnect()
    print("\n" + "=" * 70)
    print(" ALL 4 PHASE 5 TESTS PASSED (100% SUCCESS)")
    print("=" * 70)

if __name__ == "__main__":
    asyncio.run(run_phase5_tests())
