"""
Produce counter: YOLOv8n (ONNX) finds fruit, hue decides ripeness, and unit weights give an estimate.
Counts only what is found. If nothing is found, the count is zero.
"""
import logging
import os
from collections import deque
from typing import Any, Dict, List

import numpy as np
import onnxruntime as ort
from PIL import Image, ImageDraw

from app.core.config import MODELS_DIR
from app.services.image_utils import data_url, hsv

logger = logging.getLogger(__name__)

# COCO ids: 46 banana, 47 apple, 49 orange, 51 carrot. COCO has no tomato; YOLO sees them as apples or oranges.
PRODUCE_SPECS: Dict[str, Dict[str, Any]] = {
    "tomato": {"name_hi": "टमाटर", "name_en": "Tomato", "avg_weight_kg": 0.09, "mandi_rate_per_kg": 24.0, "coco": (47, 49)},
    "apple": {"name_hi": "सेब", "name_en": "Apple", "avg_weight_kg": 0.16, "mandi_rate_per_kg": 85.0, "coco": (47,)},
    "orange": {"name_hi": "संतरा", "name_en": "Orange", "avg_weight_kg": 0.15, "mandi_rate_per_kg": 42.0, "coco": (49,)},
    "banana": {"name_hi": "केला", "name_en": "Banana", "avg_weight_kg": 0.12, "mandi_rate_per_kg": 22.0, "coco": (46,)},
    "carrot": {"name_hi": "गाजर", "name_en": "Carrot", "avg_weight_kg": 0.08, "mandi_rate_per_kg": 20.0, "coco": (51,)},
}
CONF, IOU, SIZE = 0.25, 0.5, 640
COLOURS = {"ripe": (200, 45, 35), "turning": (214, 140, 0), "unripe": (40, 130, 60)}


class ProduceDetectionService:
    def __init__(self):
        self.model = ort.InferenceSession(os.path.join(MODELS_DIR, "yolov8n.onnx"), providers=["CPUExecutionProvider"])
        self.input_name = self.model.get_inputs()[0].name

    def _yolo(self, img: Image.Image, classes) -> List[Dict[str, Any]]:
        scale = SIZE / max(img.size)
        w, h = round(img.width * scale), round(img.height * scale)
        canvas = Image.new("RGB", (SIZE, SIZE), (114, 114, 114))
        canvas.paste(img.resize((w, h)), (0, 0))
        x = (np.asarray(canvas, dtype=np.float32) / 255).transpose(2, 0, 1)[None]
        out = self.model.run(None, {self.input_name: x})[0][0].T
        conf = out[:, [4 + c for c in classes]].max(axis=1)
        keep = conf > CONF
        out, conf = out[keep], conf[keep]
        cx, cy, bw, bh = out[:, 0], out[:, 1], out[:, 2], out[:, 3]
        boxes = np.stack([cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2], axis=1)
        picked = []
        order = conf.argsort()[::-1]
        while order.size:  # non-maximum suppression
            i, rest = order[0], order[1:]
            picked.append(i)
            lt, rb = np.maximum(boxes[i, :2], boxes[rest, :2]), np.minimum(boxes[i, 2:], boxes[rest, 2:])
            inter = np.prod(np.clip(rb - lt, 0, None), axis=1)
            area = np.prod(boxes[rest, 2:] - boxes[rest, :2], axis=1)
            order = rest[inter / (np.prod(boxes[i, 2:] - boxes[i, :2]) + area - inter) < IOU]
        result = []
        for i in picked:
            b = np.clip(boxes[i] / scale, 0, [img.width, img.height, img.width, img.height]).round().astype(int)
            if (b[2] - b[0]) * (b[3] - b[1]) < 0.6 * img.width * img.height:  # skip a box over the whole scene
                result.append({"box": b.tolist(), "confidence": round(float(conf[i]), 2)})
        return result

    @staticmethod
    def _red_blobs(img: Image.Image) -> List[Dict[str, Any]]:
        """Backup for tomatoes and apples too small for YOLO: round-ish red or orange patches."""
        small = img.copy()
        small.thumbnail((200, 200))
        k = img.width / small.width
        h, s, v = hsv(small)
        mask = (((h < 28) | (h > 335)) & (s > 0.5) & (v > 0.35)) | ((h >= 28) & (h < 46) & (s > 0.6) & (v > 0.6))
        seen = ~mask
        out = []
        for y, x in zip(*np.nonzero(mask)):
            if seen[y, x]:
                continue
            seen[y, x] = True
            queue, n, x0, y0, x1, y1 = deque([(y, x)]), 0, x, y, x, y
            while queue:
                cy, cx = queue.popleft()
                n += 1
                x0, y0, x1, y1 = min(x0, cx), min(y0, cy), max(x1, cx), max(y1, cy)
                for ny, nx in ((cy + 1, cx), (cy - 1, cx), (cy, cx + 1), (cy, cx - 1)):
                    if 0 <= ny < mask.shape[0] and 0 <= nx < mask.shape[1] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        queue.append((ny, nx))
            bw, bh = x1 - x0 + 1, y1 - y0 + 1
            if 0.0015 * mask.size < n < 0.25 * mask.size and 0.55 < bw / bh < 1.8 and n / (bw * bh) > 0.55:
                out.append({"box": [int(x0 * k), int(y0 * k), int((x1 + 1) * k), int((y1 + 1) * k)], "confidence": None})
        return out[:40]

    @staticmethod
    def _overlaps(a: List[int], b: List[int]) -> bool:
        w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
        smaller = min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]))
        return w > 0 and h > 0 and w * h > 0.25 * smaller

    @staticmethod
    def _ripeness(img: Image.Image, box: List[int], crop: str) -> str:
        x0, y0, x1, y1 = box
        mx, my = (x1 - x0) // 5, (y1 - y0) // 5  # centre of the box, away from leaves
        h, s, v = hsv(img.crop((x0 + mx, y0 + my, max(x1 - mx, x0 + mx + 1), max(y1 - my, y0 + my + 1))))
        valid = (s > 0.2) & (v > 0.2)
        if not valid.any():
            return "ripe"
        hue = float(np.median((h[valid] + 60) % 360)) - 60  # keeps reds on both sides of 0 together
        ripe_to, turning_to = {"orange": (48, 62), "banana": (62, 72), "carrot": (360, 360)}.get(crop, (22, 48))
        return "ripe" if hue < ripe_to else "turning" if hue < turning_to else "unripe"

    def analyze_produce(self, img: Image.Image, crop_hint: str = "tomato") -> Dict[str, Any]:
        key = (crop_hint or "").lower().strip()
        key = key if key in PRODUCE_SPECS else "tomato"
        spec = PRODUCE_SPECS[key]
        found, engine = self._yolo(img, spec["coco"]), "yolov8n"
        if key in ("tomato", "apple"):
            # Add coloured patches YOLO missed: those whose centre is not already inside a box
            extra = [b for b in self._red_blobs(img) if not any(self._overlaps(b["box"], f["box"]) for f in found)]
            if extra:
                engine = "yolov8n+colour" if found else "colour"
            found = sorted(found + extra, key=lambda d: (d["box"][1] // 80, d["box"][0]))
        counts = {"ripe": 0, "turning": 0, "unripe": 0}
        for d in found:
            d["maturity"] = self._ripeness(img, d["box"], key)
            counts[d["maturity"]] += 1

        total = len(found)
        ready = round(counts["ripe"] / total * 100) if total else 0
        weight = round(total * spec["avg_weight_kg"], 2)
        if not total:
            hi, en = ("फोटो में उपज नहीं मिली। पास से, अच्छी रोशनी में दूसरी फोटो लें।", "No produce found in this photo. Try another, closer and in good light.")
        elif ready >= 60:
            hi, en = (f"{ready}% उपज पकी है। अगले 2 दिन में तुड़ाई करें।", f"{ready}% is ripe. Pick within the next 2 days.")
        elif ready >= 30:
            hi, en = ("कुछ उपज पक चुकी है। पकी हुई पहले तोड़ें, बाकी 3-5 दिन बाद।", "Some is ripe. Pick that first and the rest in 3 to 5 days.")
        else:
            hi, en = ("उपज अभी कच्ची है। 7-10 दिन बाद फिर देखें।", "Still unripe. Check again in 7 to 10 days.")
        return {
            "crop": key, "crop_name_hi": spec["name_hi"], "crop_name_en": spec["name_en"],
            "total_count": total, "maturity_breakdown": counts, "harvest_readiness_pct": ready,
            "estimated_weight_kg": weight, "mandi_rate_per_kg": spec["mandi_rate_per_kg"],
            "estimated_market_value_inr": round(weight * spec["mandi_rate_per_kg"]),
            "advisory_hi": hi, "advisory_en": en, "detections": found, "engine": engine,
            "annotated_image_url": self._annotate(img, found),
        }

    @staticmethod
    def _annotate(img: Image.Image, found: List[Dict[str, Any]]) -> str:
        img = img.copy()
        k = 900 / max(img.size)
        img = img.resize((round(img.width * k), round(img.height * k)))
        draw = ImageDraw.Draw(img)
        for i, d in enumerate(found, 1):
            x0, y0, x1, y1 = (v * k for v in d["box"])
            colour = COLOURS[d["maturity"]]
            draw.rounded_rectangle([x0, y0, x1, y1], radius=6, outline=colour, width=4)
            draw.rounded_rectangle([x0, y0, x0 + 12 + 10 * len(str(i)), y0 + 22], radius=5, fill=colour)
            draw.text((x0 + 6, y0 + 2), str(i), fill="white", font_size=16)
        return data_url(img, 900)


produce_detector = ProduceDetectionService()
