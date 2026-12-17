import json
import logging
import os
from typing import Any, Dict, List, Optional

import numpy as np
import onnxruntime as ort

from app.core.config import MODELS_DIR

logger = logging.getLogger(__name__)
MODEL_PATH = os.path.join(MODELS_DIR, "crop_recommend.onnx")
META_PATH = os.path.join(MODELS_DIR, "model_meta.json")

# Agronomic notes for Madhya Pradesh
CROP_METADATA = {
    "soybean": {
        "name_hi": "सोयाबीन",
        "name_en": "Soybean",
        "season": "Kharif (खरीफ)",
        "varieties": ["JS 20-34", "JS 20-98", "JS 95-60", "NRC 37"],
        "sowing_window": "15 जून से 5 जुलाई (मॉनसून की पहली बारिश पर)",
        "seed_rate": "25-30 किलो प्रति एकड़",
        "irrigation": "वर्षा आधारित (Rainfed), फूल व दाना बनते समय सूखा पड़ने पर 1-2 सिंचाई",
        "soil_suitability": "मध्यम से भारी गहरी काली मिट्टी (Black Cotton Soil) जिसमें जल निकास अच्छा हो। pH 6.5 से 7.5 सर्वोत्तम।",
        "market_outlook": "इंदौर, उज्जैन और देवास सोयाबीन तेल और डीओसी (DOC) के प्रमुख व्यापार केंद्र हैं। मजबूत मंडी मांग और तत्काल नकद भुगतान।"
    },
    "wheat": {
        "name_hi": "गेहूं (शरबती / मालवी)",
        "name_en": "Wheat",
        "season": "Rabi (रबी)",
        "varieties": ["GW 322", "GW 273", "HI 1544 (पूर्णा)", "JW 3020"],
        "sowing_window": "1 नवंबर से 25 नवंबर (तापमान 20°C से नीचे आने पर)",
        "seed_rate": "40-45 किलो प्रति एकड़",
        "irrigation": "4-5 क्राउन रूट और मिल्किंग स्टेज पर महत्वपूर्ण सिंचाइयां",
        "soil_suitability": "गहरी काली दोमट मिट्टी जिसमें नमी धारण क्षमता अधिक हो।",
        "market_outlook": "मालवा का शरबती गेहूं अपनी चमक और मिठास के कारण राष्ट्रीय बाजारों में प्रीमियम मूल्य प्राप्त करता है।"
    },
    "chickpea": {
        "name_hi": "चना (देशी / काबुली)",
        "name_en": "Chickpea / Gram",
        "season": "Rabi (रबी)",
        "varieties": ["JG 11", "JG 16", "JGK 1 (काबुली)", "RVG 202"],
        "sowing_window": "15 अक्टूबर से 15 नवंबर",
        "seed_rate": "30-35 किलो प्रति एकड़ (देशी), 40-50 किलो (काबुली)",
        "irrigation": "कम पानी की आवश्यकता; फूल आने से पहले और दाना भरते समय 1-2 हल्की सिंचाई",
        "soil_suitability": "हल्की से मध्यम दोमट व भारी काली मिट्टी। जल भराव से मुक्त खेत।",
        "market_outlook": "दाल मिलों की भारी मांग, दलहन फसलों में सर्वाधिक स्थिर मंडी भाव और न्यूनतम समर्थन मूल्य (MSP) की गारंटी।"
    },
    "maize": {
        "name_hi": "मक्का (कॉर्न)",
        "name_en": "Maize",
        "season": "Kharif & Zaid (खरीफ व जायद)",
        "varieties": ["HQPM 1", "DHM 117", "Ganga 11"],
        "sowing_window": "जून-जुलाई प्रथम सप्ताह",
        "seed_rate": "7-8 किलो प्रति एकड़",
        "irrigation": "महत्वपूर्ण अवस्थाओं पर 3-4 सिंचाइयां",
        "soil_suitability": "अच्छी जल निकासी वाली बलुई दोमट या गहरी काली मिट्टी।",
        "market_outlook": "पोल्ट्री फीड और स्टार्च उद्योगों में निरंतर उच्च मांग।"
    },
    "cotton": {
        "name_hi": "कपास",
        "name_en": "Cotton",
        "season": "Kharif (खरीफ)",
        "varieties": ["Bt Cotton Hybrids", "DCH 32"],
        "sowing_window": "मई अंतिम सप्ताह से 15 जून",
        "seed_rate": "1-2 पैकेट प्रति एकड़",
        "irrigation": "5-6 सिंचाइयां",
        "soil_suitability": "गहरी काली मिट्टी (Regur soil) कपास की खेती के लिए प्रसिद्ध है।",
        "market_outlook": "निमाड़ व मालवा क्षेत्र की जिनिंग और टेक्सटाइल मिलों में भारी मांग।"
    },
    "pigeonpeas": {
        "name_hi": "अरहर / तुअर",
        "name_en": "Pigeonpea / Arhar",
        "season": "Kharif (खरीफ)",
        "varieties": ["TJT 501", "UPAS 120", "BDN 711"],
        "sowing_window": "जून के दूसरे पखवाड़े में",
        "seed_rate": "5-6 किलो प्रति एकड़",
        "irrigation": "वर्षा आधारित, फली बनते समय आवश्यकतानुसार 1 सिंचाई",
        "soil_suitability": "गहरी अच्छी जल निकास वाली दोमट या मध्यम काली मिट्टी।",
        "market_outlook": "दलहन की सबसे लोकप्रिय दाल, हमेशा उच्च मंडी भाव।"
    },
    "mustard": {
        "name_hi": "सरसों / राई",
        "name_en": "Mustard",
        "season": "Rabi (रबी)",
        "varieties": ["Pusa Bold", "Pusa Jai Kisan", "Varuna"],
        "sowing_window": "15 सितंबर से 15 अक्टूबर (अगेती), अक्टूबर अंत तक",
        "seed_rate": "1.5-2 किलो प्रति एकड़",
        "irrigation": "कम पानी; 2 सिंचाइयां (शाखाएं निकलते व दाना भरते समय)",
        "soil_suitability": "बलुई दोमट से लेकर मध्यम मिट्टी।",
        "market_outlook": "खाद्य तेल की बढ़ती खपत से तिलहन फसलों में शीर्ष लाभ।"
    },
    "mungbean": {
        "name_hi": "मूंग", "name_en": "Green gram (Moong)", "season": "Kharif & Zaid (खरीफ व जायद)",
        "varieties": ["PDM 139 (सम्राट)", "IPM 205-7 (विराट)", "TJM 3"],
        "sowing_window": "खरीफ: जून अंत से जुलाई; जायद: मार्च से अप्रैल प्रथम सप्ताह",
        "seed_rate": "8 किलो प्रति एकड़ (खरीफ), 10-12 किलो (जायद)",
        "irrigation": "खरीफ में वर्षा आधारित; जायद में 3-4 हल्की सिंचाई",
        "soil_suitability": "अच्छे जल निकास वाली दोमट या मध्यम काली मिट्टी।",
        "market_outlook": "कम अवधि (60-70 दिन) की दलहन, गेहूं के बाद अतिरिक्त आय देती है।"
    },
    "blackgram": {
        "name_hi": "उड़द", "name_en": "Black gram (Urad)", "season": "Kharif & Zaid (खरीफ व जायद)",
        "varieties": ["IPU 94-1 (उत्तरा)", "PU 31", "JU 86"],
        "sowing_window": "खरीफ: जून अंत से जुलाई मध्य; जायद: फरवरी अंत से मार्च",
        "seed_rate": "6-8 किलो प्रति एकड़",
        "irrigation": "खरीफ में वर्षा आधारित; फली बनते समय सूखा पड़ने पर 1 सिंचाई",
        "soil_suitability": "मध्यम से भारी मिट्टी जिसमें पानी न रुके।",
        "market_outlook": "दाल और पापड़ उद्योग की नियमित मांग।"
    },
    "lentil": {
        "name_hi": "मसूर", "name_en": "Lentil (Masur)", "season": "Rabi (रबी)",
        "varieties": ["JL 3", "IPL 316", "RVL 31"],
        "sowing_window": "15 अक्टूबर से 15 नवंबर",
        "seed_rate": "16-18 किलो प्रति एकड़",
        "irrigation": "कम पानी; फूल आने से पहले 1 सिंचाई",
        "soil_suitability": "दोमट से भारी काली मिट्टी, नमी रोकने वाली।",
        "market_outlook": "कम पानी में होने वाली रबी दलहन, समर्थन मूल्य घोषित है।"
    },
    "rice": {
        "name_hi": "धान", "name_en": "Rice (Paddy)", "season": "Kharif (खरीफ)",
        "varieties": ["IR 64", "MTU 1010", "Pusa Basmati 1"],
        "sowing_window": "नर्सरी: जून; रोपाई: जुलाई",
        "seed_rate": "8-10 किलो प्रति एकड़ (रोपाई)",
        "irrigation": "खेत में लगातार नमी; भरपूर पानी की जरूरत",
        "soil_suitability": "पानी रोकने वाली भारी चिकनी मिट्टी।",
        "market_outlook": "समर्थन मूल्य पर सरकारी खरीदी उपलब्ध।"
    },
    "mothbeans": {
        "name_hi": "मोठ", "name_en": "Moth bean", "season": "Kharif (खरीफ)",
        "varieties": ["RMO 40", "RMO 257"],
        "sowing_window": "जुलाई, पहली अच्छी बारिश के बाद",
        "seed_rate": "4-6 किलो प्रति एकड़",
        "irrigation": "पूरी तरह वर्षा आधारित, सूखा सहने वाली",
        "soil_suitability": "हल्की रेतीली मिट्टी।",
        "market_outlook": "नमकीन उद्योग में मांग, सीमित मंडियों में खरीदी।"
    }
}

# English text for the same crops
CROP_METADATA_EN = {
    "soybean": ("15 June to 5 July, with the first monsoon rain", "25-30 kg per acre", "Rainfed; 1-2 irrigations if it is dry at flowering or grain fill", "Medium to deep black cotton soil with good drainage, pH 6.5 to 7.5", "Indore, Ujjain and Dewas are major soybean oil and meal trading centres."),
    "wheat": ("1 to 25 November, once it drops below 20°C", "40-45 kg per acre", "4-5 irrigations; crown root and milking stages matter most", "Deep black loam that holds moisture well", "Malwa Sharbati wheat sells at a premium for its lustre and taste."),
    "chickpea": ("15 October to 15 November", "30-35 kg per acre (desi), 40-50 kg (kabuli)", "Low water need; 1-2 light irrigations before flowering and at grain fill", "Light loam to heavy black soil, never waterlogged", "Steady demand from dal mills, with a declared support price."),
    "maize": ("June to the first week of July", "7-8 kg per acre", "3-4 irrigations at critical stages", "Well-drained sandy loam or deep black soil", "Regular buying from poultry feed and starch units."),
    "cotton": ("Last week of May to 15 June", "1-2 packets per acre", "5-6 irrigations", "Deep black regur soil, known for cotton", "Strong demand from ginning and textile mills in Nimar and Malwa."),
    "pigeonpeas": ("Second half of June", "5-6 kg per acre", "Rainfed; 1 irrigation at pod formation if needed", "Deep, well-drained loam or medium black soil", "India's most widely eaten dal, so demand holds through the year."),
    "mustard": ("15 September to the end of October", "1.5-2 kg per acre", "2 irrigations, at branching and at grain fill", "Sandy loam to medium soils", "Edible oil demand supports prices."),
    "mungbean": ("Kharif: late June to July. Zaid: March to early April", "8 kg per acre (kharif), 10-12 kg (zaid)", "Rainfed in kharif; 3-4 light irrigations in zaid", "Well-drained loam or medium black soil", "A 60-70 day crop that adds income after wheat."),
    "blackgram": ("Kharif: late June to mid July. Zaid: late February to March", "6-8 kg per acre", "Rainfed in kharif; 1 irrigation if dry at pod formation", "Medium to heavy soil that does not hold standing water", "Regular demand from dal and papad makers."),
    "lentil": ("15 October to 15 November", "16-18 kg per acre", "Low water need; 1 irrigation before flowering", "Loam to heavy black soil that holds moisture", "A low-water rabi pulse with a declared support price."),
    "rice": ("Nursery in June, transplanting in July", "8-10 kg per acre (transplanted)", "Needs constant moisture and plenty of water", "Heavy clay that holds water", "Government procurement at the support price."),
    "mothbeans": ("July, after the first good rain", "4-6 kg per acre", "Fully rainfed and drought tolerant", "Light sandy soil", "Used by namkeen makers; only some mandis trade it."),
}

SEASON_CLIMATE = {
    # temperature C, humidity %, rainfall mm available to the crop
    "Kharif": (26.5, 72.0, 850.0),
    "Rabi": (19.0, 55.0, 400.0),
    "Zaid": (29.0, 65.0, 650.0),
}


def soil_card_to_model_scale(n: float, p: float, k: float):
    """
    A Soil Health Card reports available nutrients (N about 150-450, P 8-45, K 120-420 kg/ha).
    The classifier was trained on crop requirement figures (N 5-150, P 20-95, K 8-95).
    Feeding one into the other put every farm outside the training range, so map the
    card's normal range linearly onto the model's range.
    """
    def scale(v, a, b, c, d):
        return c + (min(max(v, a), b) - a) / (b - a) * (d - c)
    return scale(n, 150, 450, 5, 150), scale(p, 8, 45, 20, 95), scale(k, 120, 420, 8, 95)


class CropRecommenderService:
    """Random Forest classifier, exported to ONNX so the server does not need scikit-learn."""

    def __init__(self):
        with open(META_PATH, encoding="utf-8") as f:
            meta = json.load(f)["crop"]
        self.features: List[str] = meta["features"]
        self.classes: List[str] = meta["classes"]
        self.accuracy: float = meta["accuracy"]
        self.model = ort.InferenceSession(MODEL_PATH, providers=["CPUExecutionProvider"])
        self.is_loaded = True

    def predict(
        self,
        nitrogen: float,
        phosphorus: float,
        potassium: float,
        ph: float,
        temperature: Optional[float] = None,
        humidity: Optional[float] = None,
        rainfall: Optional[float] = None,
        season: str = "Kharif",
        district: str = "Indore",
        top_k: int = 3,
        soil_card_units: bool = False,
    ) -> List[Dict[str, Any]]:
        """Rank the crops that are actually sown in the chosen season."""
        season = season if season in SEASON_CLIMATE else "Kharif"
        t, h, r = SEASON_CLIMATE[season]
        if soil_card_units:
            nitrogen, phosphorus, potassium = soil_card_to_model_scale(nitrogen, phosphorus, potassium)
        row = np.array([[
            nitrogen, phosphorus, potassium,
            t if temperature is None else temperature,
            h if humidity is None else humidity,
            ph,
            r if rainfall is None else rainfall,
        ]], dtype=np.float32)
        probs = self.model.run(None, {"input": row})[1][0]

        in_season = [(float(probs[i]), c) for i, c in enumerate(self.classes) if season in CROP_METADATA[c]["season"]]
        total = sum(p for p, _ in in_season) or 1.0
        in_season.sort(reverse=True)

        results = []
        for prob, key in in_season[:top_k]:
            meta = CROP_METADATA[key]
            sow, seed, water, soil, market = CROP_METADATA_EN[key]
            results.append({
                "crop_id": key,
                "crop_name_hi": meta["name_hi"], "crop_name_en": meta["name_en"],
                "season": meta["season"],
                # Share of the model's vote among this season's crops
                "suitability_score": round(prob / total * 100),
                "varieties": meta["varieties"],
                "sowing_window": meta["sowing_window"], "sowing_window_en": sow,
                "seed_rate": meta["seed_rate"], "seed_rate_en": seed,
                "irrigation": meta["irrigation"], "irrigation_en": water,
                "soil_suitability": meta["soil_suitability"], "soil_suitability_en": soil,
                "market_outlook": meta["market_outlook"], "market_outlook_en": market,
            })
        return results


crop_recommender = CropRecommenderService()
