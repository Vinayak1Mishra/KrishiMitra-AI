# KrishiMitra AI — Project Architecture Document

## 1. System Overview
**KrishiMitra AI** is a modular agricultural decision-support vision pipeline designed to analyze farmer-submitted crop images without requiring manual cropping or bounding box selection.

The architecture decouples general object detection (fruit & crop counting) from fine-grained leaf disease classification, and wraps both in a strict Quality and Out-of-Distribution (OOD) rejection layer.

---

## 2. Pipeline Modules & Responsibilities

| Module | Name | Responsibility | Tech / Underlying Model |
| :--- | :--- | :--- | :--- |
| **Module H** | **Image Quality & OOD Rejection** | Checks image blur (Laplacian variance), resolution, and softmax entropy / confidence thresholding. Rejects non-plant and unreadable images. | OpenCV Laplacian variance + Softmax threshold ($\tau = 0.60$) + Shannon Entropy check |
| **Module A** | **Crop Recognition** | Identifies supported crop species (Tomato, Potato, Corn/Maize). Rejects unsupported species. | Derived from fine-grained classifier predictions |
| **Module B** | **Plant-Part Recognition** | Identifies organ part (Leaf, Fruit, Flower, Whole Plant). | Implicit in leaf dataset (PlantVillage) + YOLO bounding box object types |
| **Module C** | **Plant Health Assessment** | Determines if the specimen is Healthy, Unhealthy, or Uncertain. | Derived from class ontology mapping |
| **Module D** | **Leaf Disease Detection** | Classifies specific disease manifestations across supported crops (14 diseases + 3 healthy states). | **EfficientNet-B0** (Pretrained ImageNet backbone + custom 17-class classifier head) |
| **Module E / F** | **Fruit / Flower Condition** | Flags fruit freshness (fresh/damaged) and flower status. | Modular interface (Stubbed for extension; prevents hallucination on untrained attributes) |
| **Module G** | **Object Detection & Counting** | Detects individual fruits/plants and tallies count without double counting. | **YOLO11n** (Ultralytics, pretrained on MS COCO 80 classes, focusing on fruit/plant classes) |

---

## 3. High-Level Flowchart

```mermaid
flowchart TD
    A["Farmer Photograph Upload"] --> B["Module H: Quality Check\n(Laplacian Blur & Dimension Test)"]
    
    B -->|Blur Score < 100 or Corrupt| REJ1["❌ Reject: Blurry or Low Quality"]
    B -->|Passed Quality Filter| C["Module A, C, D: EfficientNet-B0\nCrop & Disease Inference"]
    
    C --> D{"Confidence >= 0.60\n& Entropy < 1.5?"}
    D -->|No: Uncertain / OOD| REJ2["⚠️ Reject / Warn: Unsupported Crop or Ambiguous Leaf"]
    D -->|Yes: Reliable| E["Parse Class Metadata"]
    
    E --> F["Module A: Crop Name (Tomato / Potato / Corn)"]
    E --> G["Module B: Plant Part (Leaf)"]
    E --> H["Module C: Health Status (Healthy vs Unhealthy)"]
    E --> I["Module D: Specific Disease Diagnosis"]
    
    A --> J["Module G: YOLO11n\nPretrained Fruit & Object Detection"]
    J --> K["Fruit & Crop Object Counts (Apple, Orange, Banana, Plants)"]
    
    F --> L["Integrated KrishiMitra Report"]
    G --> L
    H --> L
    I --> L
    K --> L
    REJ2 -.->|Include context| L
```

---

## 4. Input & Output Contract

### Input Contract:
- **Format:** Standard RGB image (`.jpg`, `.jpeg`, `.png`, `.webp`)
- **Resolution:** Any camera resolution (Internal transforms resize to $224 \times 224$ for classifier, $640 \times 640$ for YOLO)
- **Minimum Acceptable Dimensions:** $50 \times 50$ px

### Output Contract (JSON & Formatted UI):
```json
{
  "image": "sample_leaf.jpg",
  "status": "success",
  "image_quality": {
    "valid": true,
    "blur_score": 342.5,
    "is_blurry": false
  },
  "classification": {
    "crop": "Tomato",
    "disease": "Early blight",
    "is_healthy": false,
    "confidence": 0.962,
    "entropy": 0.21,
    "is_reliable": true
  },
  "object_detection": {
    "fruit_count": 0,
    "counts": {}
  }
}
```

---

## 5. Failure & Safety Mechanisms
1. **Never Hallucinate:** If an image of a non-supported plant (e.g., blueberry, papaya, mango) or a non-plant (e.g., shoe, dog) is fed, maximum softmax confidence drops below $0.60$ or entropy exceeds $1.50$. The system outputs `UNCERTAIN` instead of guessing a false disease.
2. **Preservation of Existing Work:** Existing experimental models (such as `krishimitra_best.keras` in Drive) are kept completely intact and never overwritten.
