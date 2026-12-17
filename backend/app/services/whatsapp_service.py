"""
KrishiMitra AI - Meta WhatsApp Cloud API Integration Service
Handles Meta Webhook validation, HMAC signature checks, inbound message routing,
and outbound message delivery (with zero-fabrication Demo Simulator mode).
"""

import hmac
import hashlib
import json
import logging
import re
from datetime import datetime
from typing import Dict, Any, Optional, List
import httpx

from app.core.config import settings
from app.core.database import database
from app.services.farm_memory import load_farm_memory
from app.services.ai_assistant import ai_assistant_service

logger = logging.getLogger(__name__)

WHATSAPP_API_URL = "https://graph.facebook.com/v19.0"


class WhatsAppService:
    def __init__(self):
        self.access_token = settings.WHATSAPP_ACCESS_TOKEN
        self.phone_number_id = settings.WHATSAPP_PHONE_NUMBER_ID
        self.verify_token = settings.WHATSAPP_VERIFY_TOKEN
        self.app_secret = settings.WHATSAPP_APP_SECRET
        self.is_live = bool(self.access_token and self.phone_number_id)
        logger.info(f"WhatsApp Service initialized (Live: {self.is_live}, Demo Mode: {settings.DEMO_MODE})")

    def verify_webhook_hub(self, mode: str, token: str, challenge: str) -> Optional[str]:
        """Validates Meta's initial webhook subscription handshake."""
        if self.verify_token and mode == "subscribe" and hmac.compare_digest(token, self.verify_token):
            logger.info("✅ WhatsApp webhook hub verification successful.")
            return challenge
        logger.warning(f"❌ WhatsApp webhook verification failed")
        return None

    def verify_hmac_signature(self, payload_bytes: bytes, signature_header: Optional[str]) -> bool:
        """Verifies X-Hub-Signature-256 for genuine Meta webhook requests."""
        if not self.app_secret:
            # Unsigned requests are fine in a local demo, never when real messages can be sent
            return not self.is_live
        if not signature_header or not signature_header.startswith("sha256="):
            return False

        expected_sig = signature_header.split("sha256=")[1]
        computed_sig = hmac.new(
            self.app_secret.encode("utf-8"),
            payload_bytes,
            hashlib.sha256
        ).hexdigest()
        return hmac.compare_digest(computed_sig, expected_sig)

    async def send_text_message(self, recipient_phone: str, message_text: str) -> Dict[str, Any]:
        """
        Sends outbound WhatsApp text message to farmer.
        In demo mode, records outbound message to database and logs.
        """
        clean_phone = recipient_phone.replace("+", "").replace("-", "").strip()

        if self.is_live:
            url = f"{WHATSAPP_API_URL}/{self.phone_number_id}/messages"
            headers = {
                "Authorization": f"Bearer {self.access_token}",
                "Content-Type": "application/json"
            }
            payload = {
                "messaging_product": "whatsapp",
                "recipient_type": "individual",
                "to": clean_phone,
                "type": "text",
                "text": {"preview_url": False, "body": message_text}
            }
            try:
                async with httpx.AsyncClient(timeout=10.0) as client:
                    resp = await client.post(url, json=payload, headers=headers)
                    return resp.json()
            except Exception as e:
                logger.error(f"WhatsApp live dispatch error: {e}")

        # Demo Simulation Mode
        db = database.db
        log_entry = {
            "recipient_phone": clean_phone,
            "direction": "outbound",
            "message_type": "text",
            "body": message_text,
            "status": "delivered_demo",
            "timestamp": datetime.utcnow().isoformat()
        }
        if db is not None:
            await db.whatsapp_messages.insert_one(log_entry)

        logger.info(f"📱 [WhatsApp Demo Sent] To: {clean_phone} | Message: {message_text[:80]}...")
        return {
            "messaging_product": "whatsapp",
            "contacts": [{"input": clean_phone, "wa_id": clean_phone}],
            "messages": [{"id": f"wamid.DEMO_{datetime.utcnow().strftime('%Y%m%d%H%M%S')}"}],
            "status": "simulated_success"
        }

    async def process_inbound_message(self, sender_phone: str, message_text: str, simulate: bool = False) -> Dict[str, Any]:
        """
        Answers a farmer's WhatsApp message, using their farm record when the number is registered.
        The public simulator passes simulate=True: it never sends a real message and never looks up
        a number, because anyone could type somebody else's.
        """
        db = database.db
        clean_phone = re.sub(r"\D", "", sender_phone)
        user = None
        if not simulate and len(clean_phone) >= 10:
            user = await db.users.find_one({"phone": {"$regex": clean_phone[-10:] + "$"}})
        farm_memory = await load_farm_memory(db, user)

        # Generate intelligent agricultural response using RAG + Farm Memory
        ai_result = await ai_assistant_service.chat(
            message=message_text,
            farm_memory=farm_memory,
            lang="hi" if re.search("[\u0900-\u097F]", message_text) else "en"
        )

        reply_text = ai_result["reply"]

        # WhatsApp uses *single* asterisks for bold and has no headings
        wa_formatted_reply = re.sub(r"^#+ (.*)$", r"*\1*", reply_text, flags=re.M).replace("**", "*")

        if simulate:
            return {"sender_phone": clean_phone, "query": message_text, "reply": wa_formatted_reply, "farm_memory_used": False}
        dispatch_result = await self.send_text_message(sender_phone, wa_formatted_reply)

        # Log inbound message
        if db is not None:
            await db.whatsapp_messages.insert_one({
                "sender_phone": clean_phone,
                "direction": "inbound",
                "message_text": message_text,
                "ai_reply": reply_text,
                "farm_memory_used": bool(user),
                "timestamp": datetime.utcnow().isoformat()
            })

        return {
            "sender_phone": clean_phone,
            "query": message_text,
            "reply": wa_formatted_reply,
            "farm_memory_used": bool(user),
            "dispatch": dispatch_result
        }


# Global singleton instance
whatsapp_service = WhatsAppService()
