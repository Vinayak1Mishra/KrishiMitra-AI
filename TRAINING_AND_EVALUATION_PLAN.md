# KrishiMitra AI — Training & Evaluation Plan

## 1. Training Strategy: Transfer Learning on Pretrained Backbone

Training deep neural networks from random weights requires millions of annotated samples and weeks of compute. To maximize reliability and achieve high accuracy on Google Colab within ~15 minutes, KrishiMitra uses **Transfer Learning with Frozen Backbones**:

1. **Backbone Feature Extractor:**
   - Architecture: `EfficientNet-B0`
   - Initial Weights: ImageNet-1K (`models.EfficientNet_B0_Weights.DEFAULT`)
   - Status during training: **Frozen (`param.requires_grad = False`)**. The pre-trained hierarchical spatial filters (edges, textures, leaf veins) are preserved without distortion.
2. **Custom Classification Head:**
   ```
   Sequential(
       Dropout(p=0.3),
       Linear(in_features=1280, out_features=512),
       ReLU(),
       Dropout(p=0.3),
       Linear(in_features=512, out_features=17)
   )
   ```
   - Only the classification head (~1.3M parameters) is trained on the target agricultural distribution.

---

## 2. Hyperparameter Configuration

| Hyperparameter | Value | Rationale |
| :--- | :--- | :--- |
| **Input Resolution** | $224 \times 224$ pixels | Standard optimal resolution for EfficientNet-B0. |
| **Batch Size** | 32 | Fits comfortably inside T4 GPU memory (16 GB) with room for pin_memory. |
| **Max Epochs** | 15 | Head typically converges around Epoch 8–11. |
| **Optimizer** | Adam ($\beta_1=0.9, \beta_2=0.999$) | Fast convergence with adaptive gradient scaling. |
| **Initial Learning Rate** | $1 \times 10^{-3}$ ($0.001$) | Standard optimal rate for linear adapter heads. |
| **LR Scheduler** | `ReduceLROnPlateau` | Halves LR (`factor=0.5`) if validation accuracy stagnates for 2 epochs. |
| **Early Stopping** | Patience = 4 epochs | Prevents overfitting and saves compute. |
| **Loss Function** | Cross-Entropy Loss | Multi-class mutual exclusivity with softmax normalization. |

---

## 3. Data Augmentation Policy

To prevent memorization of background lab artifacts present in PlantVillage images, the training pipeline applies dynamic transforms:
- `RandomHorizontalFlip(p=0.5)`
- `RandomVerticalFlip(p=0.3)`
- `RandomRotation(degrees=15)`
- `ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2)`
- ImageNet Normalization ($\mu=[0.485, 0.456, 0.406], \sigma=[0.229, 0.224, 0.225]$)

Validation and Test pipelines undergo deterministic resizing and normalization only.

---

## 4. Evaluation Metrics & Standards

Every model candidate is measured strictly on the **independent held-out Test set**:
1. **Overall Accuracy:** $\frac{\text{Correct Predictions}}{\text{Total Test Images}}$
2. **Per-Class Precision:** $\frac{TP}{TP + FP}$
3. **Per-Class Recall:** $\frac{TP}{TP + FN}$
4. **Macro F1-Score:** Unweighted mean of class F1-scores (ensures minority disease classes are evaluated equally).
5. **Weighted F1-Score:** Support-weighted average F1-score across all 17 classes.
6. **Confusion Matrix Heatmap:** Diagnostic grid highlighting class confusion pairs (e.g., Early Blight vs Late Blight).
7. **Inference Latency:** Average forward-pass duration measured in milliseconds per image on T4 GPU.

---

## 5. Out-of-Distribution (OOD) & Uncertainty Verification

To satisfy the safety requirement of **never generating false diagnoses for unsupported inputs**:
- **Confidence Threshold ($\tau = 0.60$):** Softmax probabilities below 0.60 trigger an automated `UNCERTAIN` classification.
- **Shannon Entropy Test ($H(p) = -\sum p_i \log p_i$):** If the probability distribution is flat across multiple classes (Entropy $> 1.50$), the sample is flagged as Out-of-Scope or ambiguous.
- **Test Protocol:** In Step 6 of the Colab notebook, test uploads with non-supported crop leaves (e.g., apple, grape), non-plant images (e.g., vehicles, furniture), and blurry photos to confirm proper rejection behavior.
