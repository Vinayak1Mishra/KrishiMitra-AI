import asyncio
import os
import sys

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import httpx
from app.main import app
from app.core.database import database


async def test_voice_assistant_bugfix():
    print("======================================================================")
    print("🧪 KRISHIMITRA AI — VOICE ASSISTANT END-TO-END VERIFICATION")
    print("======================================================================")

    await database.connect()

    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:

        # -------------------------------------------------------------
        # TEST 1: Exact Hindi Voice Question
        # -------------------------------------------------------------
        print("\n[TEST 1] Testing Exact User Question: 'चने में इल्ली का इलाज क्या है?'...")
        payload = {
            "message": "चने में इल्ली का इलाज क्या है?",
            "lang": "hi",
            "session_id": "voice-session-test"
        }
        res = await client.post("/api/assistant/chat", json=payload)
        assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
        data = res.json()

        reply = data["reply"]
        sources = data["retrieved_sources"]
        provider = data["provider"]
        memory_active = data["farm_memory_active"]

        print(f"  -> Provider: {provider}")
        print(f"  -> Farm Memory Injected: {memory_active}")
        print(f"  -> Retrieved Sources: {len(sources)}")
        for s in sources:
            print(f"     • {s.get('id')}: {s.get('title_hi')}")
        print(f"\n--- AI RESPONSE SNIPPET ---\n{reply[:450]}...\n--------------------------")

        # Specific agricultural validations requested:
        # 1. Recognized crop: Gram/Chickpea
        assert ("चना" in reply) or ("चने" in reply), "Reply must recognize crop as Gram/Chickpea"
        # 2. Recognized pest: caterpillar / pod borer
        assert ("इल्ली" in reply) or ("घाटी छेदक" in reply) or ("फली छेदक" in reply), "Reply must address caterpillar / pod borer"
        # 3. Verified treatments present
        assert ("एमामेक्टिन" in reply) or ("क्लोरेंट्रानिलिप्रोल" in reply) or ("नीम" in reply), "Reply must contain verified ICAR/KVK pesticide"
        # 4. Helpline / verified source present
        assert ("1800-180-1551" in reply) or ("KVK" in reply), "Reply must contain KVK / helpline reference"

        print("  ✅ TEST 1 PASSED: Hindi voice question answered with verified ICAR/KVK agronomic details.")

        # -------------------------------------------------------------
        # TEST 2: English Voice Question
        # -------------------------------------------------------------
        print("\n[TEST 2] Testing English Question: 'How to control caterpillar in gram?'...")
        en_payload = {
            "message": "How to control caterpillar in gram?",
            "lang": "en",
            "session_id": "voice-session-test"
        }
        en_res = await client.post("/api/assistant/chat", json=en_payload)
        assert en_res.status_code == 200
        en_data = en_res.json()
        en_reply = en_data["reply"]
        assert len(en_reply) > 50
        print(f"  -> English Answer Generated: {en_reply[:200]}...")
        print("  ✅ TEST 2 PASSED: English bilingual assistance verified.")

        # -------------------------------------------------------------
        # TEST 3: Empty Message Validation
        # -------------------------------------------------------------
        print("\n[TEST 3] Testing Empty & Whitespace Validation...")
        empty_res = await client.post("/api/assistant/chat", json={"message": "   ", "lang": "hi"})
        assert empty_res.status_code == 400, f"Expected 400 for empty message, got {empty_res.status_code}"
        print(f"  -> Empty Message Rejected: {empty_res.json().get('detail')}")
        print("  ✅ TEST 3 PASSED: Robust empty query guard confirmed.")

        # -------------------------------------------------------------
        # TEST 4: Voice Route Capabilities
        # -------------------------------------------------------------
        print("\n[TEST 4] Testing Voice Route Capabilities...")
        cap_res = await client.get("/api/voice/capabilities")
        assert cap_res.status_code == 200
        cap_data = cap_res.json()
        audio_fmts = cap_data.get('supported_audio_formats', cap_data.get('supported_formats', []))
        tts_eng = cap_data.get('tts_method', cap_data.get('tts_engine', 'browser'))
        print(f"  -> Voice Capabilities: formats={audio_fmts}, tts={tts_eng}")
        print("  ✅ TEST 4 PASSED: Voice infrastructure operational.")

        # -------------------------------------------------------------
        # TEST 5: Chat History Persistence
        # -------------------------------------------------------------
        print("\n[TEST 5] Testing Conversation History Persistence...")
        hist_res = await client.get("/api/assistant/history?session_id=voice-session-test")
        assert hist_res.status_code == 200
        hist_data = hist_res.json()
        msgs = hist_data.get('messages', [])
        print(f"  -> Total Turns in Session: {len(msgs)}")
        assert len(msgs) >= 2
        print("  ✅ TEST 5 PASSED: Multi-turn voice conversation memory verified.")

    await database.disconnect()

    print("\n======================================================================")
    print(" 🎉 ALL 5 VOICE ASSISTANT VERIFICATION CHECKS PASSED (100% SUCCESS)!")
    print("======================================================================\n")


if __name__ == "__main__":
    asyncio.run(test_voice_assistant_bugfix())
