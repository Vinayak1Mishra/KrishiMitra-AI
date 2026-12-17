"""
KrishiMitra AI - farming assistant

Finds matching advice in the local knowledge base, adds the farmer's own farm record, and answers
with an LLM when one is configured (see llm.py). Without an LLM it replies with the matched advice.
"""
from typing import Any, Dict, List, Optional

from app.core.config import settings
from app.services import llm
from app.services.mandi_service import MSP, mandi_service
from app.services.rag_service import rag_service
from app.services.weather_service import DISTRICTS, weather_service

PRICE_WORDS = ("भाव", "मंडी", "दाम", "समर्थन मूल्य", "msp", "price", "mandi", "rate")
WEATHER_WORDS = ("मौसम", "बारिश", "तापमान", "छिड़काव कब", "weather", "rain", "forecast", "temperature")
GREETINGS = ("नमस्ते", "राम राम", "राम-राम", "प्रणाम", "hello", "hi", "hey", "namaste")
CROP_WORDS = {
    "Soybean": ("सोयाबीन", "soy"), "Wheat": ("गेहूं", "गेहूँ", "wheat"), "Gram": ("चना", "चने", "gram", "chickpea", "chana"),
    "Mustard": ("सरसों", "mustard"), "Corn": ("मक्का", "मक्के", "corn", "maize"), "Cotton": ("कपास", "cotton"),
}


SOIL_HI = {
    "Deep Black Cotton Soil": "गहरी काली मिट्टी", "Medium Black Soil": "मध्यम काली मिट्टी", "Alluvial Soil": "जलोढ़ मिट्टी",
    "Red Loamy Soil": "लाल दोमट मिट्टी", "Sandy Loam Soil": "बलुई दोमट मिट्टी",
}


def _bullets(items: List[str]) -> str:
    return "\n".join(f"- {i}" for i in items)


class AIAssistantService:
    def _system_prompt(self, farm: Optional[Dict[str, Any]], context: str, lang: str) -> str:
        lines = [
            "You are KrishiMitra (कृषिमित्र), a farming adviser for Madhya Pradesh, India.",
            f"Answer in {'simple Hindi (Devanagari)' if lang == 'hi' else 'simple English'}, in under 180 words, with short bullets for steps.",
            "Give a pesticide or fertiliser dose only if it appears in the reference text below. Otherwise tell the farmer to ask their KVK or the Kisan Call Centre, 1800-180-1551.",
            "If you are not sure, say so. Do not answer questions that are not about farming or rural life.",
        ]
        if farm:
            soil = farm.get("soil_npk") or {}
            lines += [
                "\nThe farmer's own record:",
                f"Name: {farm.get('farmer_name')}. Place: {farm.get('village')}, {farm.get('district')}.",
                f"Land: {farm.get('land_acres')} acres, {farm.get('soil_type')}. Crops: {', '.join(farm.get('active_crops') or []) or 'none recorded'}.",
            ]
            if soil:
                lines.append(f"Soil test: N {soil.get('nitrogen')}, P {soil.get('phosphorus')}, K {soil.get('potassium')} kg/ha, pH {soil.get('soil_ph')}.")
            if farm.get("recent_disease"):
                lines.append(f"Last leaf check: {farm['recent_disease']['disease_name']}.")
        if context:
            lines.append("\nReference text:\n" + context)
        return "\n".join(lines)

    # -- answers without an LLM -------------------------------------------
    def _price_answer(self, q: str, lang: str) -> Optional[str]:
        crop = next((c for c, words in CROP_WORDS.items() if any(w in q for w in words)), None)
        if not crop:
            return None
        msp, rows = MSP[crop], mandi_service.get_prices(crop=crop)
        if lang == "hi":
            return (f"**{rows[0]['crop_hi'].split()[0]} का समर्थन मूल्य (MSP {msp['season']}): ₹{msp['rate']:,} प्रति क्विंटल**\n\n"
                    + _bullets([f"{r['mandi_hi']} मंडी, {r['crop_hi']}: ₹{r['modal_price']:,} (नमूना भाव)" for r in rows])
                    + "\n\nमंडी के भाव यहाँ नमूने के लिए हैं। बेचने से पहले आज का भाव अपनी मंडी या eNAM पर देखें।")
        return (f"**{crop} support price (MSP {msp['season']}): ₹{msp['rate']:,} per quintal**\n\n"
                + _bullets([f"{r['mandi_en']} mandi, {r['crop_en']}: ₹{r['modal_price']:,} (sample price)" for r in rows])
                + "\n\nMandi prices here are sample data. Check today's rate at your mandi or on eNAM before you sell.")

    async def _weather_answer(self, farm: Optional[Dict[str, Any]], lang: str) -> str:
        w = await weather_service.get_forecast((farm or {}).get("district") or "Indore")
        c, spray, water, d = w["current"], w["spray_advisory"], w["irrigation_advisory"], w["daily_forecast"]
        if lang == "hi":
            note = "\n\nलाइव मौसम अभी नहीं मिल पाया, इसलिए यह नमूना पूर्वानुमान है।" if w["is_sample"] else ""
            return (f"**{w['location']['city_hi']} का मौसम:** {c['condition_hi']}, {c['temperature']}°C, हवा {c['wind_speed_kmh']} किमी/घंटा\n\n"
                    + _bullets([f"कल: {d[1]['temp_min']}–{d[1]['temp_max']}°C, बारिश की संभावना {d[1]['rain_probability']}%",
                                f"छिड़काव: {spray['advice_hi']}", f"सिंचाई: {water['advice_hi']}"]) + note)
        note = "\n\nLive weather could not be reached, so this is a sample forecast." if w["is_sample"] else ""
        return (f"**{w['location']['city']} weather:** {c['condition']}, {c['temperature']}°C, wind {c['wind_speed_kmh']} km/h\n\n"
                + _bullets([f"Tomorrow: {d[1]['temp_min']}–{d[1]['temp_max']}°C, {d[1]['rain_probability']}% chance of rain",
                            f"Spraying: {spray['advice_en']}", f"Irrigation: {water['advice_en']}"]) + note)

    def _document_answer(self, doc: Dict[str, Any], farm: Optional[Dict[str, Any]], lang: str) -> str:
        hi = lang == "hi"
        out = []
        if farm and farm.get("farmer_name"):
            land, soil = farm.get("land_acres"), farm.get("soil_type")
            out.append(f"राम-राम {farm['farmer_name']} जी। आपके {land} एकड़ खेत ({SOIL_HI.get(soil, soil)}) के लिए सलाह:" if hi
                       else f"Hello {farm['farmer_name']}. Advice for your {land} acres of {soil}:")
        out += [f"### {doc['title_hi' if hi else 'title_en']}", doc["content_hi" if hi else "content_en"]]
        dos, donts = doc["dos_hi" if hi else "dos_en"], doc["donts_hi" if hi else "donts_en"]
        if dos:
            out.append(("**क्या करें**\n" if hi else "**Do**\n") + _bullets(dos))
        if donts:
            out.append(("**क्या न करें**\n" if hi else "**Avoid**\n") + _bullets(donts))
        out.append("दवा डालने से पहले डिब्बे का लेबल पढ़ें। सुधार न हो तो किसान कॉल सेंटर 1800-180-1551 पर पूछें।" if hi
                   else "Read the product label before you spray. If it does not improve, call the Kisan Call Centre on 1800-180-1551.")
        return "\n\n".join(out)

    @staticmethod
    def _no_match(q: str, farm: Optional[Dict[str, Any]], lang: str) -> str:
        name = (farm or {}).get("farmer_name")
        words = q.replace("!", " ").replace(",", " ").split()
        greeting = any(g in words or (" " in g and g in q) for g in GREETINGS)
        if lang == "hi":
            topics = _bullets(["सोयाबीन का पीलापन और गर्डल बीटल", "गेहूं की सिंचाई और गेरुआ रोग", "चने की इल्ली", "खाद की मात्रा, मौसम, मंडी भाव और सरकारी योजनाएं"])
            lead = f"राम-राम{' ' + name + ' जी' if name else ''}! मैं इन बातों में मदद कर सकता हूँ:" if greeting else "इस सवाल का पक्का जवाब मेरे पास नहीं है। मैं इन विषयों पर सलाह दे सकता हूँ:"
            return f"{lead}\n\n{topics}\n\nबाकी सवालों के लिए किसान कॉल सेंटर 1800-180-1551 पर बात करें।"
        topics = _bullets(["Soybean yellowing and girdle beetle", "Wheat irrigation and rust", "Pod borer in gram", "Fertiliser doses, weather, mandi prices and government schemes"])
        lead = f"Hello{' ' + name if name else ''}! I can help with:" if greeting else "I don't have a reliable answer to that. I can advise on:"
        return f"{lead}\n\n{topics}\n\nFor anything else, call the Kisan Call Centre on 1800-180-1551."

    async def chat(
        self,
        message: str,
        farm_memory: Optional[Dict[str, Any]] = None,
        history: Optional[List[Dict[str, str]]] = None,
        lang: str = "hi",
        **_: Any,
    ) -> Dict[str, Any]:
        q = message.lower()
        docs = rag_service.retrieve(message, top_k=2)
        facts = None
        if any(w in q for w in WEATHER_WORDS):
            facts = await self._weather_answer(farm_memory, lang)
        elif any(w in q for w in PRICE_WORDS):
            facts = self._price_answer(q, lang)

        context = "\n\n".join(x for x in (facts, rag_service.build_context_string(message, lang=lang)) if x)
        reply = await llm.chat(self._system_prompt(farm_memory, context, lang), message, history)
        provider, sources = settings.LLM_PROVIDER, docs
        if not reply:
            provider = "knowledge-base"
            if facts:
                reply, sources = facts, []
            elif docs:
                reply, sources = self._document_answer(docs[0], farm_memory, lang), docs[:1]
            else:
                reply = self._no_match(q, farm_memory, lang)
        return {
            "reply": reply,
            "provider": provider,
            "is_demo": provider == "knowledge-base",
            "retrieved_sources": [
                {"title": d.get("title_hi" if lang == "hi" else "title_en"), "crop": d.get("crop"),
                 "score": d.get("score"), "source": d.get("kvk_recommendation")}
                for d in sources
            ],
            "farm_memory_active": bool(farm_memory),
        }


ai_assistant_service = AIAssistantService()
