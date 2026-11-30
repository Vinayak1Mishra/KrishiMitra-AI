"""
KrishiMitra AI - Mandi Price Intelligence Service
Provides e-NAM / AGMARKNET aligned market rates, price trends, and sell/hold advisory
for major Madhya Pradesh APMC agricultural mandis.
"""

from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional

MP_MANDIS = ["Indore Mandi", "Ujjain Mandi", "Dewas Mandi", "Dhar Mandi", "Mandsaur Mandi", "Sehore Mandi"]

CURRENT_MANDI_DATA = [
    {
        "id": "m1",
        "crop_hi": "सोयाबीन (Soybean)",
        "crop_en": "Soybean",
        "variety": "Yellow / JS 20-34",
        "mandi": "Indore Mandi (APMC Laxmibainagar)",
        "district": "Indore",
        "modal_price": 4860,
        "min_price": 4620,
        "max_price": 4980,
        "change_amount": 65,
        "is_up": True,
        "msp": 4892,
        "arrival_quintals": 12450,
        "market_advisory_hi": "मंडियों में आवक सामान्य है। भाव एमएसपी के करीब हैं, अच्छा भाव मिलने पर 50% स्टॉक बेच सकते हैं।",
        "market_advisory_en": "Arrivals steady. Prices near MSP; recommended to sell 50% stock if holding.",
        "best_action": "HOLD_OR_STAGGER"
    },
    {
        "id": "m2",
        "crop_hi": "गेहूं शरबती (Wheat Sharbati)",
        "crop_en": "Wheat",
        "variety": "Sharbati (HI 8759)",
        "mandi": "Sehore Mandi",
        "district": "Sehore",
        "modal_price": 3280,
        "min_price": 2950,
        "max_price": 3450,
        "change_amount": 45,
        "is_up": True,
        "msp": 2275,
        "arrival_quintals": 8200,
        "market_advisory_hi": "शरबती गेहूं की प्रीमियम मांग मजबूत बनी हुई है। आने वाले सप्ताह में तेजी के संकेत हैं।",
        "market_advisory_en": "High premium demand for Sharbati wheat. Strong price support expected.",
        "best_action": "HOLD"
    },
    {
        "id": "m3",
        "crop_hi": "गेहूं लोकवन (Wheat Lokwan)",
        "crop_en": "Wheat",
        "variety": "Lokwan / GW 322",
        "mandi": "Ujjain Mandi",
        "district": "Ujjain",
        "modal_price": 2580,
        "min_price": 2420,
        "max_price": 2690,
        "change_amount": -20,
        "is_up": False,
        "msp": 2275,
        "arrival_quintals": 15600,
        "market_advisory_hi": "सरकारी समर्थन मूल्य (MSP ₹2275) से काफी ऊपर बिक रहा है। वर्तमान भाव लाभकारी हैं।",
        "market_advisory_en": "Trading comfortably above MSP of ₹2275/qtl. Good liquidation opportunity.",
        "best_action": "SELL_NOW"
    },
    {
        "id": "m4",
        "crop_hi": "चना देशी (Chickpea Desi)",
        "crop_en": "Gram",
        "variety": "Desi Chana (JG 14)",
        "mandi": "Dewas Mandi",
        "district": "Dewas",
        "modal_price": 5940,
        "min_price": 5700,
        "max_price": 6120,
        "change_amount": 110,
        "is_up": True,
        "msp": 5440,
        "arrival_quintals": 6400,
        "market_advisory_hi": "दाल मिलों की भारी मांग के कारण चने के भाव में लगातार तेजी है। स्टॉक रोक कर लाभ उठा सकते हैं।",
        "market_advisory_en": "Heavy demand from dal mills pushing gram prices higher. Favorable hold outlook.",
        "best_action": "HOLD"
    },
    {
        "id": "m5",
        "crop_hi": "डॉलर चना (Kabuli Chana)",
        "crop_en": "Gram",
        "variety": "Kabuli / Dollar",
        "mandi": "Indore Mandi",
        "district": "Indore",
        "modal_price": 12800,
        "min_price": 11500,
        "max_price": 13600,
        "change_amount": 250,
        "is_up": True,
        "msp": 5440,
        "arrival_quintals": 3100,
        "market_advisory_hi": "निर्यात मांग के कारण डॉलर चना ऐतिहासिक ऊंचे स्तरों पर है।",
        "market_advisory_en": "Export demand keeping Dollar/Kabuli chana at multi-month highs.",
        "best_action": "SELL_NOW"
    },
    {
        "id": "m6",
        "crop_hi": "सरसों (Mustard)",
        "crop_en": "Mustard",
        "variety": "Pusa Bold / Black Mustard",
        "mandi": "Mandsaur Mandi",
        "district": "Mandsaur",
        "modal_price": 5680,
        "min_price": 5350,
        "max_price": 5850,
        "change_amount": 40,
        "is_up": True,
        "msp": 5650,
        "arrival_quintals": 4800,
        "market_advisory_hi": "तेल मिलों द्वारा खरीद तेज। भाव एमएसपी के स्तर पर टिके हुए हैं।",
        "market_advisory_en": "Oilseed crushers active. Prices steady around MSP support.",
        "best_action": "HOLD_OR_STAGGER"
    },
    {
        "id": "m7",
        "crop_hi": "मक्का (Corn / Maize)",
        "crop_en": "Corn",
        "variety": "Yellow Maize",
        "mandi": "Dhar Mandi",
        "district": "Dhar",
        "modal_price": 2260,
        "min_price": 2100,
        "max_price": 2340,
        "change_amount": 15,
        "is_up": True,
        "msp": 2225,
        "arrival_quintals": 9500,
        "market_advisory_hi": "पोल्ट्री व स्टार्च उद्योगों की नियमित खरीद जारी है।",
        "market_advisory_en": "Steady procurement from poultry and starch feed manufacturers.",
        "best_action": "SELL_NOW"
    }
]


def generate_historical_trends(crop_name: str = "Soybean", days: int = 15) -> List[Dict[str, Any]]:
    """Generates 15-day price progression data for Recharts visualization."""
    base_price = 4860
    if "wheat" in crop_name.lower():
        base_price = 2580
    elif "gram" in crop_name.lower() or "chana" in crop_name.lower():
        base_price = 5940
    elif "mustard" in crop_name.lower():
        base_price = 5680
    elif "corn" in crop_name.lower():
        base_price = 2260

    trends = []
    now = datetime.now()
    # Simulated smooth seasonal walk
    offsets = [-120, -90, -110, -70, -50, -40, -10, 20, 15, 30, 45, 60, 50, 70, 65]
    if len(offsets) < days:
        offsets = offsets * 2
    offsets = offsets[-days:]

    for i in range(days):
        dt = now - timedelta(days=(days - 1 - i))
        price = base_price + offsets[i]
        trends.append({
            "date": dt.strftime("%d %b"),
            "price": price,
            "arrivals": int(10000 + (offsets[i] * 40)),
            "msp": 4892 if "soy" in crop_name.lower() else (2275 if "wheat" in crop_name.lower() else 5440)
        })

    return trends


class MandiService:
    def get_prices(self, crop: Optional[str] = None, district: Optional[str] = None) -> List[Dict[str, Any]]:
        results = CURRENT_MANDI_DATA
        if crop:
            c_low = crop.lower()
            results = [r for r in results if c_low in r["crop_en"].lower() or c_low in r["crop_hi"].lower()]
        if district:
            d_low = district.lower()
            results = [r for r in results if d_low in r["district"].lower()]
        return results

    def get_history(self, crop: str = "Soybean", days: int = 15) -> List[Dict[str, Any]]:
        return generate_historical_trends(crop, days)


# Global singleton instance
mandi_service = MandiService()
