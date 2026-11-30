# KrishiMitra AI — Model Verification Report

## 1. Executive Summary
To prevent redundant training and unverified weights, every candidate model was researched against official developer documentation, research papers, and code repositories. Two primary verified models were selected to power the system.

---

## 2. Approved Models

### Model 1: Ultralytics YOLO11n (Nano)
* **Official Repository:** [https://github.com/ultralytics/ultralytics](https://github.com/ultralytics/ultralytics)
* **Documentation:** [https://docs.ultralytics.com/models/yolo11/](https://docs.ultralytics.com/models/yolo11/)
* **Original Developer:** Ultralytics (Glenn Jocher et al.)
* **Release Date:** September 2024
* **Pretraining Dataset:** MS COCO (Common Objects in Context) — 80 object classes
* **Pretrained Checkpoint File:** `yolo11n.pt` (~5.6 MB)
* **Direct Download Method:** Auto-downloaded via `from ultralytics import YOLO; model = YOLO('yolo11n.pt')`
* **Architecture:** CSPDarknet backbone with C3k2 blocks and C2PSA spatial attention mechanisms.
* **Relevant Native Agricultural Classes:**
  * Class 46: `banana`
  * Class 47: `apple`
  * Class 49: `orange`
  * Class 50: `broccoli`
  * Class 51: `carrot`
  * Class 58: `potted plant`
* **Evaluation Metrics on COCO Val:**
  * $mAP_{50-95}$: 39.5%
  * Latency: ~1.5 ms on T4 GPU / ~56 ms on CPU
* **License:** GNU Affero General Public License v3.0 (AGPL-3.0) for both code and weights.
* **Colab Compatibility:** 100% compatible via `pip install ultralytics`.
* **Fine-tuning Requirement:** ❌ No fine-tuning needed for COCO fruit counting.

---

### Model 2: TorchVision EfficientNet-B0
* **Official Repository:** [PyTorch / TorchVision Models](https://pytorch.org/vision/stable/models/efficientnet.html)
* **Original Authors:** Mingxing Tan & Quoc V. Le (Google Research, Brain Team, ICML 2019)
* **Pretraining Dataset:** ImageNet-1K (1,000 object categories, 1.28 million training images)
* **Pretrained Weights Tag:** `models.EfficientNet_B0_Weights.DEFAULT` (ImageNet1K_V1)
* **Direct Download Method:** Auto-downloaded natively via PyTorch TorchVision:
  ```python
  from torchvision import models
  backbone = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.DEFAULT)
  ```
* **Architecture:** Compound-scaled Mobile Inverted Bottleneck Convolution (MBConv) with Squeeze-and-Excitation (SE) optimization.
* **Input Resolution:** $224 \times 224 \times 3$
* **Parameters:** ~5.3M total parameters (~4.0M backbone frozen, ~1.3M classifier head)
* **Baseline ImageNet Performance:**
  * Top-1 Accuracy: 77.7%
  * Top-5 Accuracy: 93.6%
* **License:** BSD-3-Clause (TorchVision model code and weights).
* **Colab Compatibility:** 100% native in Google Colab (pre-installed PyTorch).
* **Fine-tuning Requirement:** ✅ Transfer learning required — backbone frozen, custom classification head trained on PlantVillage 17-class subset.

---

## 3. Investigated Candidates (Omitted / Deferred)

| Candidate Model | Source / Author | Investigation Findings & Rationale for Deferral |
| :--- | :--- | :--- |
| **PhenoVision** | Research Framework | Automated plant reproductive phenology framework. Weights are not distributed as a standardized plug-and-play PyTorch checkpoint for multi-crop classification; primarily an academic benchmark framework. Deferred. |
| **YOLO26** | Ultralytics (Jan 2026) | NMS-free edge-first architecture. YOLO11n provides more mature community stability, smaller resource footprint on free-tier Colab, and identical COCO fruit classes. |
| **PlantVillage Direct Author Checkpoint** | Mohanty, Hughes & Salathé (2015) | Original 2016 paper trained early Caffe AlexNet/GoogLeNet models. Those 2016 weights are obsolete compared to modern transfer learning on EfficientNet backbones. |
| **Fruit Freshness Checkpoints** | Various Kaggle Kernels | No standardized, verified, officially maintained author checkpoint exists across commercial fruit types. Adding arbitrary community weights introduces reliability risks. |
