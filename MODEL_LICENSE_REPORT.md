# KrishiMitra AI — Model & Dataset License Report

## 1. Compliance Matrix

| Asset | Source / Author | License | Academic / Demo Use | Commercial Closed-Source Use |
| :--- | :--- | :--- | :---: | :---: |
| **YOLO11n Code & Weights** | Ultralytics Inc. | **AGPL-3.0** | ✅ Permitted (Free) | ⚠️ Requires Enterprise License or full source disclosure under AGPL-3.0 |
| **EfficientNet-B0 Backbone** | PyTorch / TorchVision | **BSD-3-Clause** | ✅ Permitted (Free) | ✅ Permitted (Permissive open source) |
| **PlantVillage Dataset** | Hughes & Salathé (Penn State) | **CC0 1.0 (Public Domain)** | ✅ Permitted (Free) | ✅ Permitted (Commercial friendly) |
| **OpenCV / SciPy / Albumentations** | Respective Open Source Orgs | **Apache 2.0 / BSD** | ✅ Permitted (Free) | ✅ Permitted |

---

## 2. In-Depth License Analysis

### A. Ultralytics YOLO11 Licensing (AGPL-3.0)
- **Scope:** Covers Ultralytics library, model architectures, and pre-trained `.pt` weights.
- **Copyleft Provision:** If an application utilizing YOLO11 is deployed over a network (e.g., as a SaaS API or web platform), the containing application's source code must be made publicly available under the AGPL-3.0 license.
- **Enterprise Option:** For proprietary, closed-source commercial deployments where source code disclosure is prohibited, an enterprise commercial license must be procured directly from Ultralytics.
- **Current Project Status:** Compliant under open-source research and educational terms.

### B. EfficientNet-B0 (BSD-3-Clause)
- **Scope:** TorchVision implementation and default ImageNet weights.
- **Terms:** Highly permissive. Permits redistribution in source and binary forms, with or without modification, provided the copyright notice and disclaimer are retained.
- **Current Project Status:** Fully compliant for both research and commercial derivatives.

### C. PlantVillage Dataset (CC0 1.0)
- **Scope:** Original plant disease leaf imagery.
- **Terms:** Dedicated to the public domain worldwide. You can copy, modify, distribute, and perform the work, even for commercial purposes, without asking for permission.
- **Current Project Status:** Fully compliant.
