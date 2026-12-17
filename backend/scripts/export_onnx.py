"""
Convert the trained models to ONNX, which is what the server loads.
Run after retraining:  python scripts/export_onnx.py   (needs requirements-train.txt)
"""
import json
import os

import joblib
import onnx as onnx_lib
from skl2onnx import to_onnx
from skl2onnx.common.data_types import FloatTensorType
from ultralytics import YOLO

MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "models")


def path(name):
    return os.path.join(MODELS, name)


def save(model, name):
    model.ir_version = 9  # readable by the onnxruntime version pinned in requirements.txt
    onnx_lib.save(model, path(name))


crop, yields = joblib.load(path("crop_recommend.pkl")), joblib.load(path("yield_predict.pkl"))
for name, pkg, options in (("crop_recommend", crop, {"zipmap": False}), ("yield_predict", yields, None)):
    n = pkg["model"].n_features_in_
    onnx = to_onnx(pkg["model"], initial_types=[("input", FloatTensorType([None, n]))], options=options,
                   target_opset={"": 17, "ai.onnx.ml": 3})
    save(onnx, f"{name}.onnx")

with open(path("model_meta.json"), "w") as f:
    json.dump({
        "crop": {"features": crop["features"], "classes": [str(c) for c in crop["classes"]], "accuracy": crop["accuracy"]},
        "yield": {"feature_cols": yields["feature_cols"], "r2_score": yields["r2_score"], "mae": yields["mae"]},
    }, f, indent=1)

exported = YOLO(path("yolov8n.pt")).export(format="onnx", imgsz=640, simplify=False, opset=17)
save(onnx_lib.load(exported), "yolov8n.onnx")
print("Exported ONNX models to", os.path.normpath(MODELS))
