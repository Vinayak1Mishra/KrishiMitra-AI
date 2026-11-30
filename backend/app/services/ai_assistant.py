"""
KrishiMitra AI - Conversational AI Assistant Service
Integrates LLMs (Gemini, Groq, OpenAI) with RAG and Personal Farm Memory
"""

import json
import logging
import os
from typing import Dict, Any, List, Optional
from app.core.config import settings
from app.services.rag_service import rag_service

logger = logging.getLogger(__name__)


class AIAssistantService:
    def __init__(self):
        self.provider = settings.LLM_PROVIDER
        self.api_key = settings.LLM_API_KEY
        self.model_name = settings.LLM_MODEL_NAME
        logger.info(f"AI Assistant initialized with provider: {self.provider} (Demo fallback: {settings.DEMO_MODE})")

    def _build_system_prompt(self, farm_memory: Optional[Dict[str, Any]] = None, lang: str = "hi") -> str:
        """Constructs an agricultural advisor system prompt with injected personal farm memory."""
        prompt = [
            "You are KrishiMitra (कृषिमित्र), a compassionate, expert AI agricultural companion designed for Indian farmers, specifically Madhya Pradesh (Malwa & Nimar regions).",
            "Your advice must be practical, ICAR/KVK verified, easy to understand, and contain precise dosages (per acre) and safety precautions.",
            "Always be encouraging, respectful, and address the farmer personally.",
        ]

        if farm_memory:
            farmer_name = farm_memory.get("farmer_name", "किसान मित्र")
            village = farm_memory.get("village", "मध्य प्रदेश")
            district = farm_memory.get("district", "इंदौर")
            land_acres = farm_memory.get("land_acres", "4.0")
            soil_type = farm_memory.get("soil_type", "काली मिट्टी (Black Cotton Soil)")
            active_crops = farm_memory.get("active_crops", ["Soybean", "Wheat"])
            recent_disease = farm_memory.get("recent_disease", None)
            soil_npk = farm_memory.get("soil_npk", {})

            prompt.append("\n=== FARMER'S PERSONAL FARM MEMORY ===")
            prompt.append(f"Farmer Name: {farmer_name}")
            prompt.append(f"Farm Location: {village}, District: {district}, Madhya Pradesh")
            prompt.append(f"Land Holding: {land_acres} Acres")
            prompt.append(f"Soil Type: {soil_type}")
            prompt.append(f"Active Growing Crops: {', '.join(active_crops) if isinstance(active_crops, list) else active_crops}")
            if soil_npk:
                prompt.append(f"Soil Test Profile: N={soil_npk.get('nitrogen', 260)} kg/ha, P={soil_npk.get('phosphorus', 22)} kg/ha, K={soil_npk.get('potassium', 310)} kg/ha, pH={soil_npk.get('soil_ph', 7.2)}")
            if recent_disease:
                prompt.append(f"Recent Leaf Diagnosis: {recent_disease.get('disease_name', 'None')} ({recent_disease.get('health_status', 'Healthy')})")
            prompt.append("Always reference their farm conditions naturally when answering their questions.")

        return "\n".join(prompt)

    async def _call_gemini_api(self, system_prompt: str, user_message: str, rag_context: str) -> Optional[str]:
        """Calls Google Gemini API if configured."""
        if not self.api_key or self.provider != "gemini":
            return None

        try:
            import google.generativeai as genai
            genai.configure(api_key=self.api_key)
            model = genai.GenerativeModel(
                model_name=self.model_name or "gemini-1.5-flash",
                system_instruction=system_prompt
            )
            full_prompt = f"{rag_context}\n\nFarmer's Question: {user_message}"
            response = await model.generate_content_async(full_prompt)
            return response.text
        except Exception as e:
            logger.warning(f"Gemini API call failed: {e}. Falling back to domain RAG simulation.")
            return None

    def _generate_simulation_response(
        self,
        user_message: str,
        farm_memory: Optional[Dict[str, Any]] = None,
        retrieved_docs: Optional[List[Dict[str, Any]]] = None,
        lang: str = "hi"
    ) -> str:
        """
        Deterministic, high-quality agricultural advisor response generator
        using RAG knowledge base + Personal Farm Memory.
        Zero hallucination: uses verified KVK packages of practice.
        """
        farmer_name = farm_memory.get("farmer_name", "किसान भाई") if farm_memory else "किसान भाई"
        village = farm_memory.get("village", "इंदौर") if farm_memory else "इंदौर"
        land_acres = farm_memory.get("land_acres", "4.5") if farm_memory else "4.5"
        soil_type = farm_memory.get("soil_type", "काली मिट्टी") if farm_memory else "काली मिट्टी"
        crops = farm_memory.get("active_crops", ["सोयाबीन", "गेहूं"]) if farm_memory else ["सोयाबीन", "गेहूं"]
        crops_str = ", ".join(crops) if isinstance(crops, list) else str(crops)

        # If RAG found verified matching document
        if retrieved_docs and len(retrieved_docs) > 0:
            top_doc = retrieved_docs[0]
            title = top_doc.get("title_hi" if lang == "hi" else "title_en", "")
            content = top_doc.get("content_hi" if lang == "hi" else "content_en", "")
            kvk_source = top_doc.get("kvk_recommendation", "कृषि विज्ञान केंद्र (KVK) इंदौर")

            if lang == "hi":
                response = f"**राम-राम {farmer_name} जी!**\n\n"
                response += f"आपके **{village}** के खेत ({land_acres} एकड़ {soil_type}) और **{crops_str}** की स्थिति को ध्यान में रखते हुए KVK वैज्ञानिक सलाह निम्नलिखित है:\n\n"
                response += f"### 📌 {title}\n\n"
                response += f"{content}\n\n"
                if top_doc.get("dos_hi"):
                    response += "✅ **जरूरी सावधानियां (Do's):**\n"
                    for d in top_doc.get("dos_hi", []):
                        response += f"- {d}\n"
                    response += "\n"
                if top_doc.get("donts_hi"):
                    response += "❌ **क्या न करें (Don'ts):**\n"
                    for nd in top_doc.get("donts_hi", []):
                        response += f"- {nd}\n"
                    response += "\n"
                response += f"🔬 **प्रमाणित संदर्भ:** {kvk_source}\n"
                response += "📞 *यदि समस्या 3 दिनों में न सुधरे तो किसान कॉल सेंटर 1800-180-1551 पर संपर्क करें।*"
            else:
                response = f"**Hello {farmer_name}!**\n\n"
                response += f"Based on your farm profile in **{village}** ({land_acres} acres of {soil_type}) with active crops **{crops_str}**, here is the verified KVK advisory:\n\n"
                response += f"### 📌 {title}\n\n"
                response += f"{content}\n\n"
                response += f"🔬 **Source:** {kvk_source}\n"
                response += "📞 *For urgent support, dial Kisan Call Center: 1800-180-1551.*"
            return response

        # General intelligent fallback if query not matched in top RAG topics
        q_lower = user_message.lower()
        if any(w in q_lower for w in ["नमस्ते", "hello", "hi", "राम राम", "pranam"]):
            if lang == "hi":
                return (
                    f"**राम-राम {farmer_name} जी!** 🙏\n\n"
                    f"मैं आपका निजी कृषि सहायक **कृषिमित्र** हूँ। मुझे आपके **{village}** स्थित खेत ({land_acres} एकड़, {soil_type}) की पूरी जानकारी है।\n\n"
                    f"आप मुझसे पूछ सकते हैं:\n"
                    f"1. **सोयाबीन व गेहूं की बीमारियों का समाधान**\n"
                    f"2. **सिंचाई का सही समय और खाद (यूरिया/DAP) की मात्रा**\n"
                    f"3. **कीट नियंत्रण (इल्ली, सफेद मक्खी, गर्डल बीटल)**\n"
                    f"4. **सरकारी योजनाएं (PM-किसान, फसल बीमा)**\n\n"
                    f"बताइए आज आपकी फसल के लिए क्या सेवा करूँ?"
                )
            else:
                return (
                    f"**Greetings {farmer_name}!** 🙏\n\n"
                    f"I am **KrishiMitra**, your personal AI farming companion. I have access to your farm profile in **{village}** ({land_acres} acres, {soil_type}).\n\n"
                    f"How can I assist you today with crop selection, fertilizer calculation, disease diagnosis, or mandi rates?"
                )

        if lang == "hi":
            return (
                f"**नमस्ते {farmer_name} जी,**\n\n"
                f"आपके प्रश्न *'{user_message}'* के संदर्भ में आपके {village} के खेत ({soil_type}) हेतु सलाह:\n\n"
                f"- **मिट्टी व पोषण:** बुवाई से पहले मृदा परीक्षण अनुसार संतुलित NPK (120:60:40) और 10 किग्रा जिंक सल्फेट प्रति एकड़ अवश्य दें।\n"
                f"- **कीट व रोग सतर्कता:** खेत में नियमित सुबह के समय पत्तियों के नीचे कीट अंडों और फफूंद धब्बों की निगरानी करें।\n"
                f"- **जल प्रबंधन:** अत्यधिक पानी भराव से बचें ताकि जड़ों में सड़ांध (Root rot) न लगे।\n\n"
                f"अधिक सटीक जानकारी के लिए आप मुझे पत्ती की फोटो भेज सकते हैं या रोग का विशेष लक्षण लिखकर बता सकते हैं।"
            )
        else:
            return (
                f"**Hello {farmer_name},**\n\n"
                f"Regarding your query *'{user_message}'* for your farm in {village} ({soil_type}):\n\n"
                f"- **Nutrition:** Maintain balanced NPK according to soil test and supplement with 10kg Zinc Sulfate per acre.\n"
                f"- **Pest Monitoring:** Inspect the underside of leaves during morning hours for pest larvae and fungal spots.\n"
                f"- **Drainage:** Ensure proper drainage in heavy black soil to prevent root rot.\n\n"
                f"You can also upload a leaf photo to the Crop Doctor for instant automated pathology diagnosis."
            )

    async def chat(
        self,
        message: str,
        user_info: Optional[Dict[str, Any]] = None,
        farm_memory: Optional[Dict[str, Any]] = None,
        conversation_history: Optional[List[Dict[str, str]]] = None,
        lang: str = "hi"
    ) -> Dict[str, Any]:
        """
        Main entry point for multi-turn conversational AI.
        Integrates RAG retrieval, Farm Memory, and configured LLM provider.
        """
        # 1. RAG Knowledge Retrieval
        retrieved_docs = rag_service.retrieve(message, top_k=2)
        rag_context = rag_service.build_context_string(message, lang=lang)

        # 2. Build personalized system prompt
        system_prompt = self._build_system_prompt(farm_memory=farm_memory, lang=lang)

        # 3. Attempt Live LLM API if configured
        reply = None
        provider_used = "simulation"
        is_demo = True

        if self.api_key and self.provider == "gemini":
            reply = await self._call_gemini_api(system_prompt, message, rag_context)
            if reply:
                provider_used = "google-gemini-1.5-flash"
                is_demo = False

        # 4. Fallback to Agricultural RAG Simulation Engine (Deterministic & Accurate)
        if not reply:
            reply = self._generate_simulation_response(
                user_message=message,
                farm_memory=farm_memory,
                retrieved_docs=retrieved_docs,
                lang=lang
            )
            provider_used = "krishimitra-agri-rag-engine"
            is_demo = True

        return {
            "reply": reply,
            "provider": provider_used,
            "is_demo": is_demo,
            "retrieved_sources": [
                {
                    "title": doc.get("title_hi" if lang == "hi" else "title_en"),
                    "crop": doc.get("crop"),
                    "score": doc.get("score"),
                    "source": doc.get("kvk_recommendation")
                }
                for doc in retrieved_docs
            ],
            "farm_memory_active": bool(farm_memory)
        }


# Global singleton instance
ai_assistant_service = AIAssistantService()
