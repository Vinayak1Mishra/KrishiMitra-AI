"""
Crop Doctor image analysis. Uses the best method that is available:

1. cnn      - a trained PyTorch checkpoint (backend/data/models/disease_model.pth), local use only
2. vision   - Google Gemini, when LLM_PROVIDER=gemini and LLM_API_KEY are set
3. colour   - measures green, yellow and brown leaf area from the pixels and names the
              disease that pattern most often means for the chosen crop

Method 3 is a screening aid, not a trained classifier, so it never reports a confidence score.
"""
import io
import logging
import math
import os
from typing import Any, Dict, Optional

import numpy as np
from PIL import Image, ImageFilter

from app.core.config import settings
from app.services import llm
from app.services.disease_knowledge import DEFAULT_DISEASE_INFO, DISEASE_KNOWLEDGE
from app.services.disease_knowledge_en import DEFAULT_DISEASE_INFO_EN, DISEASE_KNOWLEDGE_EN
from app.services.image_utils import hsv, open_rgb, sharpness

logger = logging.getLogger(__name__)

CROPS = ["Soybean", "Wheat", "Chickpea", "Tomato", "Potato"]
MIN_LEAF_SHARE = 0.12
HEALTHY_BELOW = 0.10

# crop -> (mostly yellow, mostly brown or dark, healthy)
COLOUR_RULES = {
    "Soybean": ("Soybean___Yellow_Mosaic_Virus", "Soybean___Rust", "Soybean___Healthy"),
    "Wheat": ("Wheat___Yellow_Rust", "Wheat___Brown_Rust", "Wheat___Healthy"),
    "Chickpea": ("Chickpea___Ascochyta_Blight", "Chickpea___Ascochyta_Blight", "Chickpea___Healthy"),
    "Tomato": ("Tomato___Early_blight", "Tomato___Early_blight", "Tomato___healthy"),
    "Potato": ("Potato___Late_blight", "Potato___Late_blight", "Potato___healthy"),
}


class DiseaseDetectionService:
    def __init__(self):
        self.classes = list(DISEASE_KNOWLEDGE.keys())
        self.model = None
        self._load_cnn()

    @property
    def method(self) -> str:
        if self.model is not None:
            return "cnn"
        if settings.llm_enabled and settings.LLM_PROVIDER == "gemini":
            return "vision"
        return "colour"

    def _load_cnn(self):
        if not os.path.exists(settings.DISEASE_MODEL_PATH):
            return
        try:
            import torch
            from torchvision import models
            model = models.mobilenet_v2(weights=None)
            model.classifier[1] = torch.nn.Linear(model.last_channel, len(self.classes))
            ckpt = torch.load(settings.DISEASE_MODEL_PATH, map_location="cpu", weights_only=True)
            model.load_state_dict(ckpt.get("model_state_dict", ckpt))
            self.model = model.eval()
            logger.info("Loaded leaf disease CNN")
        except Exception as e:
            logger.warning("Could not load the leaf disease CNN: %s", e)

    # -- result builders ---------------------------------------------------
    @staticmethod
    def _rejected(hi: str, en: str, blur: Optional[float] = None) -> Dict[str, Any]:
        return {"status": "REJECTED", "message": en, "message_hi": hi, "health_status": "Uncertain", "blur_score": blur}

    @staticmethod
    def _result(key: Optional[str], crop: str, method: str, confidence: Optional[float] = None, **extra) -> Dict[str, Any]:
        known = key in DISEASE_KNOWLEDGE
        info = DISEASE_KNOWLEDGE[key] if known else DEFAULT_DISEASE_INFO
        symptoms, organic, chemical, prevention = DISEASE_KNOWLEDGE_EN[key] if known else DEFAULT_DISEASE_INFO_EN
        return {
            "status": "SUCCESS" if known else "UNCERTAIN",
            "message": "Analysis complete.",
            "crop": info["crop"] if known else crop,
            "disease_key": key if known else None,
            "disease_name_hi": info["name_hi"], "disease_name_en": info["name_en"],
            "health_status": "Uncertain" if not known else "Healthy" if "healthy" in key.lower() else "Unhealthy",
            "method": method, "confidence": confidence,
            "symptoms": info["symptoms"], "symptoms_en": symptoms,
            "organic_treatment": info["organic_treatment"], "organic_treatment_en": organic,
            "chemical_treatment": info["chemical_treatment"], "chemical_treatment_en": chemical,
            "prevention": info["prevention"], "prevention_en": prevention,
            **extra,
        }

    # -- analysis ----------------------------------------------------------
    @staticmethod
    def measure_leaf(img: Image.Image) -> Dict[str, float]:
        """Share of the photo that is leaf, and how the leaf splits into green, yellow and brown."""
        small = img.copy()
        small.thumbnail((256, 256))
        h, s, v = hsv(small)
        coloured = (s > 0.18) & (v > 0.12)
        green = coloured & (h >= 62) & (h < 170)
        yellow = coloured & (h >= 40) & (h < 62) & (v > 0.42)
        brown = coloured & (h >= 12) & (h < 40) & (v < 0.80)
        plant = green | yellow
        # Dead tissue is often grey, purple or near black. Count it only where leaf surrounds it.
        near = np.asarray(
            Image.fromarray((plant * 255).astype(np.uint8)).filter(ImageFilter.BoxBlur(9)), dtype=np.float32
        ) / 255
        dark = ~plant & ~brown & (v < 0.62) & (near > 0.5)
        brown = (brown & (near > 0.3)) | dark
        leaf = green | yellow | brown
        n = int(leaf.sum())
        if n == 0 or green.sum() + yellow.sum() == 0:
            return {"leaf_share": 0.0, "green": 0.0, "yellow": 0.0, "brown": 0.0}
        return {
            "leaf_share": round(n / leaf.size, 3), "green": round(float(green.sum()) / n, 3),
            "yellow": round(float(yellow.sum()) / n, 3), "brown": round(float(brown.sum()) / n, 3),
        }

    async def analyze(self, data: bytes, crop_hint: Optional[str] = None) -> Dict[str, Any]:
        try:
            img = open_rgb(data)
        except Exception:
            return self._rejected("यह फोटो खुल नहीं रही है। दूसरी JPG या PNG फोटो चुनें।", "This photo could not be opened. Choose another JPG or PNG.")
        if min(img.size) < 100:
            return self._rejected("फोटो बहुत छोटी है। पास से नई फोटो लें।", "The photo is too small. Take a new one from closer.")
        blur = round(sharpness(img), 1)
        if blur < settings.BLUR_THRESHOLD:
            return self._rejected("फोटो धुंधली है। पत्ती पर फोकस करके दिन की रोशनी में फिर से लें।", "The photo is blurred. Focus on the leaf and retake it in daylight.", blur)
        crop = next((c for c in CROPS if c.lower() == (crop_hint or "").strip().lower()), "Soybean")

        leaf = self.measure_leaf(img)
        extra = {"blur_score": blur, "leaf_analysis": leaf}
        if leaf["leaf_share"] < MIN_LEAF_SHARE:
            return self._rejected("फोटो में पत्ती साफ नहीं दिख रही। एक पत्ती को पास से लेकर फोटो खींचें।", "No clear leaf in this photo. Fill the frame with one leaf and try again.", blur)

        if self.model is not None:
            return self._run_cnn(img, crop, extra)
        if self.method == "vision":
            answer = await self._ask_gemini(img, crop)
            if answer:
                key = answer.get("diagnosis")
                return self._result(key if key in self.classes else None, crop, "vision",
                                    certainty=answer.get("certainty"), **extra)
        return self._screen_by_colour(leaf, crop, extra)

    def _screen_by_colour(self, leaf: Dict[str, float], crop: str, extra: Dict[str, Any]) -> Dict[str, Any]:
        yellow_key, brown_key, healthy_key = COLOUR_RULES[crop]
        if leaf["yellow"] + leaf["brown"] < HEALTHY_BELOW:
            key = healthy_key
        else:
            key = yellow_key if leaf["yellow"] >= leaf["brown"] else brown_key
        return self._result(key, crop, "colour", **extra)

    def _run_cnn(self, img: Image.Image, crop: str, extra: Dict[str, Any]) -> Dict[str, Any]:
        import torch
        x = np.asarray(img.resize((224, 224)), dtype=np.float32) / 255
        x = (x - np.array([0.485, 0.456, 0.406], np.float32)) / np.array([0.229, 0.224, 0.225], np.float32)
        with torch.no_grad():
            probs = torch.softmax(self.model(torch.from_numpy(x.transpose(2, 0, 1))[None]), 1)[0].numpy()
        conf = float(probs.max())
        entropy = float(-sum(p * math.log(p + 1e-10) for p in probs))
        sure = conf >= settings.CONFIDENCE_THRESHOLD and entropy <= settings.ENTROPY_THRESHOLD
        return self._result(self.classes[int(probs.argmax())] if sure else None, crop, "cnn", conf, entropy=entropy, **extra)

    async def _ask_gemini(self, img: Image.Image, crop: str) -> Optional[Dict[str, Any]]:
        buf = io.BytesIO()
        small = img.copy()
        small.thumbnail((768, 768))
        small.save(buf, "JPEG", quality=85)
        options = [c for c in self.classes if c.startswith(crop)]
        return await llm.vision_json(
            f"This should be a {crop} leaf from a farm in Madhya Pradesh, India. Pick the one option that fits what "
            f"you see, or \"Unknown\" if it is another plant, not a leaf, or fits none of them.\nOptions: {options}\n"
            'Reply as JSON: {"diagnosis": "<option or Unknown>", "certainty": "low|medium|high"}',
            buf.getvalue(),
        )


disease_detector = DiseaseDetectionService()
