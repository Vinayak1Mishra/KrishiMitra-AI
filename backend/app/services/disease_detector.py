import os
import time
import math
from typing import Dict, Any, Tuple, Optional
from PIL import Image

from app.core.config import settings
from app.services.disease_knowledge import DISEASE_KNOWLEDGE, DEFAULT_DISEASE_INFO

try:
    import torch
    import torch.nn as nn
    from torchvision import models, transforms
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False

try:
    import cv2
    import numpy as np
    CV2_AVAILABLE = True
except ImportError:
    CV2_AVAILABLE = False

DISEASE_CLASSES = list(DISEASE_KNOWLEDGE.keys())

class DiseaseDetectionService:
    def __init__(self):
        self.model = None
        self.device = None
        self.is_loaded = False
        self.classes = DISEASE_CLASSES
        self._initialize_model()

    def _initialize_model(self):
        """Attempt to load real PyTorch model weights if available on disk."""
        possible_paths = [
            settings.DISEASE_MODEL_PATH,
            "./checkpoints/efficientnet_b0_disease_v1.pth",
            os.path.join(os.path.dirname(__file__), "..", "..", "data", "models", "disease_model.pth"),
        ]

        checkpoint_path = None
        for p in possible_paths:
            if os.path.exists(p):
                checkpoint_path = p
                break

        if TORCH_AVAILABLE and checkpoint_path:
            try:
                self.device = torch.device('cuda' if torch.cuda.is_available() else 'cpu')
                # Load backbone
                model = models.mobilenet_v2(weights=None)
                num_classes = len(self.classes)
                model.classifier[1] = nn.Linear(model.last_channel, num_classes)
                
                # Load state dict
                checkpoint = torch.load(checkpoint_path, map_location=self.device)
                if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
                    model.load_state_dict(checkpoint['model_state_dict'])
                else:
                    model.load_state_dict(checkpoint)
                    
                model.to(self.device)
                model.eval()
                self.model = model
                self.is_loaded = True
                print(f"✅ Loaded Crop Disease Detection Model from {checkpoint_path}")
            except Exception as e:
                print(f"⚠️ Could not load disease model: {e}")
                self.is_loaded = False
        else:
            self.is_loaded = False

    def check_image_quality(self, image_path: str) -> Tuple[bool, float, str]:
        """Validate resolution, readability, and blur using Laplacian variance."""
        try:
            with Image.open(image_path) as img:
                w, h = img.size
                if w < 60 or h < 60:
                    return False, 0.0, f"Image resolution too low ({w}x{h}px). Minimum required is 60x60px."
        except Exception as e:
            return False, 0.0, f"Invalid or corrupt image file: {str(e)}"

        blur_score = 160.0
        if CV2_AVAILABLE:
            try:
                img_cv = cv2.imread(image_path)
                if img_cv is not None:
                    gray = cv2.cvtColor(img_cv, cv2.COLOR_BGR2GRAY)
                    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())
                    if blur_score < settings.BLUR_THRESHOLD:
                        return False, blur_score, f"Image is too blurry (blur index: {blur_score:.1f} < {settings.BLUR_THRESHOLD}). Please focus clearly on the plant leaf."
            except Exception:
                pass

        return True, blur_score, "Image passed quality inspection."

    def analyze(self, image_path: str, crop_hint: Optional[str] = None) -> Dict[str, Any]:
        """
        Execute disease detection analysis adhering strictly to safety specifications:
        1. Validate quality / blur
        2. If real model loaded -> Execute PyTorch inference + threshold
        3. If model not loaded & DEMO_MODE=true -> Return realistic marked demo output
        4. If model not loaded & DEMO_MODE=false -> Return MODEL_NOT_CONFIGURED (zero fabrication)
        """
        # 1. Quality Check
        is_valid, blur_score, quality_msg = self.check_image_quality(image_path)
        if not is_valid:
            return {
                "status": "REJECTED",
                "message": quality_msg,
                "blur_score": blur_score,
                "crop": None,
                "disease_name_hi": None,
                "disease_name_en": None,
                "health_status": "Uncertain",
                "confidence": None,
                "entropy": None,
                "symptoms": None,
                "organic_treatment": [],
                "chemical_treatment": [],
                "prevention": [],
                "is_demo": False
            }

        # 2. Genuine PyTorch Inference if Model is Available
        if self.is_loaded and TORCH_AVAILABLE and self.model:
            return self._run_pytorch_inference(image_path, blur_score)

        # 3. Demo Simulation Mode (for UI & viva presentations)
        if settings.DEMO_MODE:
            return self._run_demo_simulation(image_path, blur_score, crop_hint)

        # 4. Strict Zero-Fabrication Fallback
        return {
            "status": "MODEL_NOT_CONFIGURED",
            "message": (
                "AI Disease Model is not yet configured on this machine. "
                "Train the model using KrishiMitra_AI_Final.ipynb in Colab or "
                "set DEMO_MODE=true in backend/.env to preview the interface."
            ),
            "blur_score": blur_score,
            "crop": None,
            "disease_name_hi": None,
            "disease_name_en": None,
            "health_status": "Uncertain",
            "confidence": None,
            "entropy": None,
            "symptoms": None,
            "organic_treatment": [],
            "chemical_treatment": [],
            "prevention": [],
            "is_demo": False
        }

    def _run_pytorch_inference(self, image_path: str, blur_score: float) -> Dict[str, Any]:
        """Real PyTorch forward pass."""
        try:
            transform = transforms.Compose([
                transforms.Resize((224, 224)),
                transforms.ToTensor(),
                transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
            ])

            img = Image.open(image_path).convert('RGB')
            tensor = transform(img).unsqueeze(0).to(self.device)

            with torch.no_grad():
                output = self.model(tensor)
                probs = torch.softmax(output, dim=1)[0]
                confidence = float(probs.max())
                pred_idx = int(probs.argmax())
                entropy = float(-torch.sum(probs * torch.log(probs + 1e-10)))

            # Threshold check
            if confidence < settings.CONFIDENCE_THRESHOLD or entropy > settings.ENTROPY_THRESHOLD:
                return {
                    "status": "UNCERTAIN",
                    "message": (
                        f"AI diagnosis confidence ({confidence:.1%}) is below certainty threshold ({settings.CONFIDENCE_THRESHOLD:.1%}). "
                        f"This may be an unsupported crop or ambiguous leaf pattern. Please consult an agricultural expert."
                    ),
                    "blur_score": blur_score,
                    "crop": "Uncertain",
                    "disease_name_hi": "अनिश्चित निदान (Uncertain)",
                    "disease_name_en": "Uncertain / Out-of-Distribution",
                    "health_status": "Uncertain",
                    "confidence": confidence,
                    "entropy": entropy,
                    "symptoms": "पत्ती पर स्पष्ट रोग लक्षण पहचान में नहीं आ रहे हैं।",
                    "organic_treatment": DEFAULT_DISEASE_INFO["organic_treatment"],
                    "chemical_treatment": DEFAULT_DISEASE_INFO["chemical_treatment"],
                    "prevention": DEFAULT_DISEASE_INFO["prevention"],
                    "is_demo": False
                }

            # Map predicted class
            predicted_class = self.classes[pred_idx]
            info = DISEASE_KNOWLEDGE.get(predicted_class, DEFAULT_DISEASE_INFO)
            is_healthy = "healthy" in predicted_class.lower()

            return {
                "status": "SUCCESS",
                "message": "AI Crop Doctor diagnosis completed successfully.",
                "blur_score": blur_score,
                "crop": info["crop"],
                "disease_name_hi": info["name_hi"],
                "disease_name_en": info["name_en"],
                "health_status": "Healthy" if is_healthy else "Unhealthy",
                "confidence": confidence,
                "entropy": entropy,
                "symptoms": info["symptoms"],
                "organic_treatment": info["organic_treatment"],
                "chemical_treatment": info["chemical_treatment"],
                "prevention": info["prevention"],
                "is_demo": False
            }
        except Exception as e:
            return {
                "status": "ERROR",
                "message": f"Inference execution error: {str(e)}",
                "blur_score": blur_score,
                "crop": None,
                "disease_name_hi": None,
                "disease_name_en": None,
                "health_status": "Uncertain",
                "confidence": None,
                "entropy": None,
                "symptoms": None,
                "organic_treatment": [],
                "chemical_treatment": [],
                "prevention": [],
                "is_demo": False
            }

    def _run_demo_simulation(self, image_path: str, blur_score: float, crop_hint: Optional[str] = None) -> Dict[str, Any]:
        """Realistic simulated inference for testing when running without GPU/weights."""
        # Determine disease based on crop hint or default to Soybean Yellow Mosaic Virus
        target_key = "Soybean___Yellow_Mosaic_Virus"
        if crop_hint:
            ch = crop_hint.lower()
            if "wheat" in ch or "gehu" in ch:
                target_key = "Wheat___Brown_Rust"
            elif "chickpea" in ch or "chana" in ch:
                target_key = "Chickpea___Ascochyta_Blight"
            elif "tomato" in ch:
                target_key = "Tomato___Early_blight"
            elif "potato" in ch:
                target_key = "Potato___Late_blight"

        info = DISEASE_KNOWLEDGE.get(target_key, DEFAULT_DISEASE_INFO)

        return {
            "status": "SUCCESS",
            "message": "⚠️ DEMO SIMULATION MODE: Showing realistic diagnostic preview for evaluation.",
            "blur_score": blur_score,
            "crop": info["crop"],
            "disease_name_hi": info["name_hi"],
            "disease_name_en": info["name_en"],
            "health_status": "Unhealthy",
            "confidence": 0.964,
            "entropy": 0.22,
            "symptoms": info["symptoms"],
            "organic_treatment": info["organic_treatment"],
            "chemical_treatment": info["chemical_treatment"],
            "prevention": info["prevention"],
            "is_demo": True
        }

disease_detector = DiseaseDetectionService()
