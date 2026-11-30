"""
KrishiMitra AI - Meta WhatsApp Cloud API Webhook & Simulation Routes
"""

from typing import Optional, Dict, Any
from fastapi import APIRouter, Request, Query, HTTPException, status, Header, Response
from pydantic import BaseModel, Field

from app.services.whatsapp_service import whatsapp_service
from app.core.config import settings
from app.core.database import database

router = APIRouter(prefix="/whatsapp", tags=["Meta WhatsApp Cloud API"])


class WhatsAppSimulateRequest(BaseModel):
    phone_number: str = Field(default="+919826012345", description="Simulated farmer WhatsApp phone number")
    message: str = Field(default="सोयाबीन में पत्तियों पर पीलापन आ रहा है, क्या उपाय करें?", description="Farmer WhatsApp query")


@router.get("/webhook")
async def verify_whatsapp_webhook(
    hub_mode: Optional[str] = Query(None, alias="hub.mode"),
    hub_challenge: Optional[str] = Query(None, alias="hub.challenge"),
    hub_verify_token: Optional[str] = Query(None, alias="hub.verify_token")
):
    """
    Meta Cloud API Webhook Verification Endpoint.
    Responds to Meta's subscription challenge during webhook registration.
    """
    if not hub_mode or not hub_verify_token:
        return {"status": "waiting_for_meta_challenge", "info": "Provide hub.mode, hub.challenge, and hub.verify_token"}

    challenge_response = whatsapp_service.verify_webhook_hub(hub_mode, hub_verify_token, hub_challenge or "")
    if challenge_response:
        return Response(content=challenge_response, media_type="text/plain")

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Verification token mismatch"
    )


@router.post("/webhook")
async def handle_whatsapp_webhook(
    request: Request,
    x_hub_signature_256: Optional[str] = Header(None)
):
    """
    Processes inbound messages from Meta WhatsApp Cloud API.
    Verifies HMAC-SHA256 signature, parses payload, and replies via WhatsApp.
    """
    payload_bytes = await request.body()

    # Validate HMAC signature if configured
    if not whatsapp_service.verify_hmac_signature(payload_bytes, x_hub_signature_256):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid WhatsApp X-Hub-Signature-256"
        )

    try:
        body = await request.json()
    except Exception:
        return {"status": "ignored", "reason": "non_json_payload"}

    # Extract WhatsApp message components
    entry_list = body.get("entry", [])
    for entry in entry_list:
        for change in entry.get("changes", []):
            value = change.get("value", {})
            messages = value.get("messages", [])
            for msg in messages:
                sender_phone = msg.get("from", "")
                msg_type = msg.get("type", "")

                if msg_type == "text":
                    text_body = msg.get("text", {}).get("body", "")
                    await whatsapp_service.process_inbound_message(sender_phone, text_body)

    return {"status": "success", "message": "webhook_processed"}


@router.post("/simulate")
async def simulate_whatsapp_chat(req: WhatsAppSimulateRequest):
    """
    Interactive WhatsApp Simulator for B.Tech Viva demonstration.
    Allows testing WhatsApp AI flows without needing live Meta API keys.
    """
    result = await whatsapp_service.process_inbound_message(
        sender_phone=req.phone_number,
        message_text=req.message
    )
    return {
        "status": "simulated_success",
        "farmer_phone": result["sender_phone"],
        "inbound_query": result["query"],
        "whatsapp_reply": result["reply"],
        "farm_memory_used": result["farm_memory_used"],
        "mode": "Simulation / Meta Cloud API Ready"
    }


@router.get("/status")
def get_whatsapp_status():
    """Returns WhatsApp Business Cloud API integration status."""
    return {
        "is_live_connected": whatsapp_service.is_live,
        "phone_number_id": settings.WHATSAPP_PHONE_NUMBER_ID or "NOT_CONFIGURED (Demo Active)",
        "verify_token": settings.WHATSAPP_VERIFY_TOKEN or "krishimitra-webhook-secret-token",
        "demo_mode": settings.DEMO_MODE,
        "webhook_url": "https://<your-domain>/api/whatsapp/webhook",
        "capabilities": [
            "Inbound Hindi/English text processing",
            "Personal Farm Memory lookup via phone number",
            "RAG agricultural advisory injection",
            "HMAC-SHA256 webhook signature security",
            "Outbound message dispatch & simulation logging"
        ]
    }
