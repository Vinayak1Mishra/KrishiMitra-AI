"""
KrishiMitra AI - Crop Yield Predictor Inference Service
Evaluates agronomic parameters to project yield, total harvest, revenue, and limiting factors.
"""

import json
import logging
import os
from typing import Any, Dict

import numpy as np
import onnxruntime as ort

from app.core.config import MODELS_DIR
from app.services.mandi_service import MSP

logger = logging.getLogger(__name__)

MODEL_PATH = os.path.join(MODELS_DIR, "yield_predict.onnx")
META_PATH = os.path.join(MODELS_DIR, "model_meta.json")

IRRIGATION_TYPES = [
    "Rainfed Only (Barani)",
    "Limited Irrigation (2-3 times)",
    "Full Irrigation (Tubewell/Canal)",
    "Drip/Sprinkler Modern System",
]


class YieldPredictorService:
    """Random Forest regressor, exported to ONNX so the server does not need scikit-learn."""

    def __init__(self):
        with open(META_PATH, encoding="utf-8") as f:
            meta = json.load(f)["yield"]
        self.feature_cols = meta["feature_cols"]
        self.r2_score = meta["r2_score"]
        self.mae = meta["mae"]
        self.model = ort.InferenceSession(MODEL_PATH, providers=["CPUExecutionProvider"])

    def _per_acre(self, crop, soil_type, irrigation_types, n, p, k, ph, rainfall):
        rows = np.zeros((len(irrigation_types), len(self.feature_cols)), dtype=np.float32)
        index = {c: i for i, c in enumerate(self.feature_cols)}
        for row, irrigation in zip(rows, irrigation_types):
            for col, v in (("nitrogen", n), ("phosphorus", p), ("potassium", k), ("soil_ph", ph), ("rainfall_mm", rainfall)):
                row[index[col]] = v
            for col in (f"crop_{crop}", f"soil_type_{soil_type}", f"irrigation_type_{irrigation}"):
                if col in index:
                    row[index[col]] = 1.0
        return [round(max(2.0, float(v)), 2) for v in self.model.run(None, {"input": rows})[0].ravel()]

    def predict(
        self,
        crop: str,
        soil_type: str,
        irrigation_type: str,
        nitrogen: float,
        phosphorus: float,
        potassium: float,
        soil_ph: float,
        land_area_acres: float = 1.0,
        rainfall_mm: float = 750.0
    ) -> Dict[str, Any]:
        """
        Predicts expected yield (q/acre) and total economic outcome.
        """
        # Crop normalization
        clean_crop = crop.capitalize()
        if "soy" in crop.lower():
            clean_crop = "Soybean"
        elif "wheat" in crop.lower() or "gehu" in crop.lower():
            clean_crop = "Wheat"
        elif "chana" in crop.lower() or "gram" in crop.lower() or "chickpea" in crop.lower():
            clean_crop = "Gram"
        elif "corn" in crop.lower() or "maize" in crop.lower() or "makka" in crop.lower():
            clean_crop = "Corn"
        elif "mustard" in crop.lower() or "sarson" in crop.lower():
            clean_crop = "Mustard"
        elif "cotton" in crop.lower() or "kapas" in crop.lower():
            clean_crop = "Cotton"

        if clean_crop not in MSP:
            clean_crop = "Soybean"

        scenarios = self._per_acre(
            clean_crop, soil_type, [*IRRIGATION_TYPES, irrigation_type],
            nitrogen, phosphorus, potassium, soil_ph, rainfall_mm,
        )
        pred_yield_per_acre = scenarios.pop()

        # Round and bound
        total_production = round(pred_yield_per_acre * land_area_acres, 2)
        min_expected = round(max(1.5, pred_yield_per_acre * 0.88), 2)
        max_expected = round(pred_yield_per_acre * 1.14, 2)

        # Revenue estimation
        rate = MSP[clean_crop]["rate"]
        expected_revenue = round(total_production * rate)
        min_revenue = round(min_expected * land_area_acres * rate)
        max_revenue = round(max_expected * land_area_acres * rate)

        # Soil and water notes, as (Hindi, English). Nutrient limits follow Soil Health Card ratings.
        notes = []
        if clean_crop in ("Soybean", "Gram") and phosphorus < 10:
            notes.append(("फास्फोरस कम है, जो दलहन की जड़ ग्रंथियों के लिए जरूरी है। बुवाई पर 100 किलो SSP प्रति एकड़ दें।",
                          "Phosphorus is low, and legume root nodules need it. Give 100 kg SSP per acre at sowing."))
        if clean_crop not in ("Soybean", "Gram") and nitrogen < 280:
            notes.append(("नाइट्रोजन कम श्रेणी में है (280 से नीचे)। यूरिया एक बार में न देकर 2-3 हिस्सों में दें।",
                          "Nitrogen rates low (under 280). Split urea into 2-3 doses instead of one."))
        if soil_ph > 8.0:
            notes.append((f"मिट्टी क्षारीय है (pH {soil_ph}), जिससे जिंक और आयरन कम मिलते हैं। गोबर खाद के साथ 10 किलो जिंक सल्फेट प्रति एकड़ दें।",
                          f"Soil is alkaline (pH {soil_ph}), which locks up zinc and iron. Add 10 kg zinc sulphate per acre with farmyard manure."))
        elif soil_ph < 6.0:
            notes.append((f"मिट्टी अम्लीय है (pH {soil_ph})। मिट्टी जांच के अनुसार बुवाई से पहले चूना डालें।",
                          f"Soil is acidic (pH {soil_ph}). Apply lime before sowing, at the rate your soil test gives."))
        if "Rainfed" in irrigation_type:
            notes.append(("फसल केवल बारिश पर निर्भर है। नमी बचाने के लिए चौड़ी क्यारी-नाली (BBF) पद्धति से बोएं।",
                          "The crop depends on rain alone. Sow on broad beds and furrows (BBF) to hold moisture."))
        if not notes:
            notes.append(("मिट्टी और सिंचाई में कोई बड़ी कमी नहीं दिखी। समय पर निराई और कीट निगरानी जारी रखें।",
                          "No major soil or water gap shows up. Keep weeding on time and scouting for pests."))

        return {
            "crop": clean_crop,
            "soil_type": soil_type,
            "irrigation_type": irrigation_type,
            "land_area_acres": land_area_acres,
            "yield_per_acre_quintals": pred_yield_per_acre,
            "total_production_quintals": total_production,
            "yield_range": {
                "min_per_acre": min_expected,
                "expected_per_acre": pred_yield_per_acre,
                "max_per_acre": max_expected,
                "total_min_quintals": round(min_expected * land_area_acres, 2),
                "total_max_quintals": round(max_expected * land_area_acres, 2)
            },
            "market_projection": {
                "mandi_rate_per_quintal": rate,
                "expected_revenue_inr": expected_revenue,
                "revenue_range_inr": {
                    "min": min_revenue,
                    "max": max_revenue
                },
                "msp_season": MSP[clean_crop]["season"]
            },
            "recommendations_hi": [n[0] for n in notes],
            "recommendations": [n[1] for n in notes],
            "irrigation_scenarios": [
                {"irrigation_type": t, "yield_per_acre": y} for t, y in zip(IRRIGATION_TYPES, scenarios)
            ],
            "model_metadata": {
                "model_type": "RandomForestRegressor",
                "accuracy_r2": self.r2_score,
                "mae_quintals": self.mae,
                "is_active": self.model is not None
            }
        }


# Global singleton instance
yield_predictor = YieldPredictorService()
