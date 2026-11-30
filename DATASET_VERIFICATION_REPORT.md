# KrishiMitra AI — Dataset Verification Report

## 1. Selected Primary Dataset: PlantVillage (3-Crop Target Subset)

* **Original Authors:** David P. Hughes & Marcel Salathé (Penn State University & EPFL, 2015)
* **Seminal Paper:** *"Using Deep Learning for Image-Based Plant Disease Detection"*, Frontiers in Plant Science (2016).
* **Official Primary Source:** [spMohanty/PlantVillage-Dataset](https://github.com/spMohanty/PlantVillage-Dataset)
* **Kaggle Mirror Distribution:** `vipoooool/new-plant-diseases-dataset` (Standard augmented & pre-sorted distribution)
* **Dataset License:** Creative Commons Zero (CC0 1.0) / Public Domain dedication.
* **Full Dataset Statistics:** ~54,306 images across 38 classes and 14 crop species.

---

## 2. KrishiMitra 17-Class Target Subset

To optimize training time (~15 minutes on Google Colab T4 GPU) while addressing high-impact staple crops, KrishiMitra focuses strictly on 3 major crops:

| # | Class Folder Name | Crop | Health / Disease Name | Type |
| :- | :--- | :--- | :--- | :--- |
| 1 | `Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot` | Corn (Maize) | Cercospora / Gray Leaf Spot | Fungal |
| 2 | `Corn_(maize)___Common_rust_` | Corn (Maize) | Common Rust | Fungal |
| 3 | `Corn_(maize)___Northern_Leaf_Blight` | Corn (Maize) | Northern Leaf Blight | Fungal |
| 4 | `Corn_(maize)___healthy` | Corn (Maize) | Healthy Corn Leaf | Normal |
| 5 | `Potato___Early_blight` | Potato | Early Blight (*Alternaria solani*) | Fungal |
| 6 | `Potato___Late_blight` | Potato | Late Blight (*Phytophthora infestans*) | Oomycete |
| 7 | `Potato___healthy` | Potato | Healthy Potato Leaf | Normal |
| 8 | `Tomato___Bacterial_spot` | Tomato | Bacterial Spot (*Xanthomonas*) | Bacterial |
| 9 | `Tomato___Early_blight` | Tomato | Early Blight (*Alternaria solani*) | Fungal |
| 10 | `Tomato___Late_blight` | Tomato | Late Blight (*Phytophthora infestans*) | Oomycete |
| 11 | `Tomato___Leaf_Mold` | Tomato | Leaf Mold (*Passalora fulva*) | Fungal |
| 12 | `Tomato___Septoria_leaf_spot` | Tomato | Septoria Leaf Spot | Fungal |
| 13 | `Tomato___Spider_mites Two-spotted_spider_mite` | Tomato | Two-Spotted Spider Mite | Pest |
| 14 | `Tomato___Target_Spot` | Tomato | Target Spot (*Corynespora cassiicola*) | Fungal |
| 15 | `Tomato___Tomato_Yellow_Leaf_Curl_Virus` | Tomato | Tomato Yellow Leaf Curl Virus (TYLCV) | Viral |
| 16 | `Tomato___Tomato_mosaic_virus` | Tomato | Tomato Mosaic Virus (ToMV) | Viral |
| 17 | `Tomato___healthy` | Tomato | Healthy Tomato Leaf | Normal |

---

## 3. Split Strategy & Data Leakage Prevention

* **Train Split (~70%):** Standard training subset with random horizontal/vertical flips, rotations ($\pm 15^\circ$), and color jittering.
* **Validation Split (~15%):** Used for model selection and early stopping checkpointing.
* **Independent Test Split (~15%):** Held-out images never exposed to training or validation loops, used strictly for final generalization metrics.
* **Zero Leakage:** No identical image files or augmented duplicates cross between train and val/test splits.

---

## 4. Investigated Alternative Datasets

| Dataset | Images / Format | Findings & Comparison |
| :--- | :--- | :--- |
| **PlantDoc** (Singh et al. 2020) | 2,569 field images with bounding boxes (13 species, 30 classes) | Excellent real-world field variation, but heavily noisy annotations and small sample size per class (~80 images/class). Best suited for future YOLO fine-tuning rather than primary disease baseline. |
| **DigiGreen / Crop_Disease_Images** | Kaggle distribution | Inconsistent class definitions and variable quality control compared to benchmark PlantVillage. |
| **Kaggle Fresh & Rotten Fruits** | ~12,000 images (Apples, Bananas, Oranges) | Useful for fruit freshness, but adds extra training complexity to MVP. Left for Phase 2 expansion. |
