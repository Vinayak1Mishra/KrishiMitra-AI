"""
KrishiMitra AI - Mandi price service

MSP values are the rates announced by the Government of India (Kharif 2026-27, 13 May 2026;
Rabi 2027-28, 30 September 2026). The mandi prices themselves are SAMPLE DATA for the demo:
they are not a live AGMARKNET feed, and the API says so in `is_sample`.
"""
import random
from datetime import datetime, timedelta
from typing import Any, Dict, List, Optional

# Rs per quintal
MSP = {
    "Soybean": {"rate": 5708, "season": "2026-27"},
    "Corn": {"rate": 2410, "season": "2026-27"},
    "Cotton": {"rate": 8267, "season": "2026-27"},
    "Wheat": {"rate": 2610, "season": "2027-28"},
    "Gram": {"rate": 5958, "season": "2027-28"},
    "Mustard": {"rate": 6613, "season": "2027-28"},
}

SAMPLE_PRICES = [
    # id, crop, hindi, english, mandi hi, mandi en, district, min, modal, max, change
    ("m1", "Soybean", "सोयाबीन पीली", "Soybean, yellow", "इंदौर", "Indore", "Indore", 4620, 4860, 4980, 65),
    ("m2", "Wheat", "गेहूं शरबती", "Wheat, Sharbati", "सीहोर", "Sehore", "Sehore", 2950, 3280, 3450, 45),
    ("m3", "Wheat", "गेहूं लोकवन", "Wheat, Lokwan", "उज्जैन", "Ujjain", "Ujjain", 2420, 2580, 2690, -20),
    ("m4", "Gram", "चना देशी", "Gram, desi", "देवास", "Dewas", "Dewas", 5700, 5940, 6120, 110),
    ("m6", "Mustard", "सरसों", "Mustard", "मंदसौर", "Mandsaur", "Mandsaur", 5350, 5680, 5850, 40),
    ("m7", "Corn", "मक्का पीला", "Corn, yellow", "धार", "Dhar", "Dhar", 2100, 2260, 2340, 15),
    ("m8", "Cotton", "कपास", "Cotton", "खरगोन", "Khargone", "Khargone", 7350, 7820, 8140, -60),
]


def _advice(modal: int, msp: int) -> Dict[str, str]:
    """Plain comparison with MSP. It is arithmetic, not a price forecast."""
    gap = modal - msp
    if gap < -0.02 * msp:
        return {
            "position": "BELOW_MSP",
            "advice_hi": f"यह भाव समर्थन मूल्य से ₹{-gap:,} कम है। बेचने से पहले सरकारी खरीदी केंद्र और पंजीयन की जानकारी लें।",
            "advice_en": f"This is ₹{-gap:,} under the support price. Check government procurement before you sell.",
        }
    if gap <= 0.02 * msp:
        return {
            "position": "NEAR_MSP",
            "advice_hi": "भाव समर्थन मूल्य के बराबर चल रहा है। पास की दूसरी मंडियों के भाव भी देख लें।",
            "advice_en": "The price is level with the support price. Compare nearby mandis too.",
        }
    return {
        "position": "ABOVE_MSP",
        "advice_hi": f"यह भाव समर्थन मूल्य से ₹{gap:,} ऊपर है। खुली मंडी में बेचना फायदेमंद है।",
        "advice_en": f"This is ₹{gap:,} over the support price, so the open market pays more.",
    }


class MandiService:
    def get_prices(self, crop: Optional[str] = None, district: Optional[str] = None) -> List[Dict[str, Any]]:
        rows = []
        for pid, key, hi, en, mhi, men, dist, lo, modal, hi_price, change in SAMPLE_PRICES:
            if crop and crop.lower() not in (key + " " + en).lower() and crop not in hi:
                continue
            if district and district.lower() not in dist.lower():
                continue
            msp = MSP[key]["rate"]
            rows.append({
                "id": pid, "crop": key, "crop_hi": hi, "crop_en": en,
                "mandi_hi": mhi, "mandi_en": men, "mandi": f"{men} Mandi", "district": dist,
                "min_price": lo, "modal_price": modal, "max_price": hi_price,
                "change_amount": change, "is_up": change > 0,
                "msp": msp, "msp_season": MSP[key]["season"], "gap_to_msp": modal - msp,
                **_advice(modal, msp),
            })
        return rows

    def get_history(self, crop: str = "Soybean", days: int = 15) -> List[Dict[str, Any]]:
        """Sample daily series that ends on the same modal price and change the price list shows."""
        rows = self.get_prices(crop=crop) or self.get_prices(crop="Soybean")
        row = rows[-1] if crop.lower() == "wheat" else rows[0]
        today = datetime.utcnow() + timedelta(hours=5, minutes=30)
        rng = random.Random(f"{row['crop']}-{row['district']}")
        step = max(8, round(row["modal_price"] * 0.008))
        series = [row["modal_price"], row["modal_price"] - row["change_amount"]]
        while len(series) < days:
            series.append(series[-1] + rng.randint(-step, step - step // 3))
        series = series[:days][::-1]
        return [
            {"date": (today - timedelta(days=days - 1 - i)).strftime("%Y-%m-%d"), "price": p, "msp": row["msp"]}
            for i, p in enumerate(series)
        ]


mandi_service = MandiService()
