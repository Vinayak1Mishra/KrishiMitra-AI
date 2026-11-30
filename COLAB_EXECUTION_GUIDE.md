# KrishiMitra AI — Google Colab Execution Guide

Yeh guide aapko Google Colab par **KrishiMitra AI** chalane ke liye complete step-by-step instructions deta hai.

---

## 📋 Pre-requisites (Shuru karne se pehle)

1. **Google Account:** Google Colab aur Google Drive access ke liye.
2. **Kaggle Account (Free):**
   - [kaggle.com](https://www.kaggle.com) par login karein.
   - Apni profile photo par click karein $\to$ **Settings** (ya Account).
   - Scroll down karke **"Create New Token"** par click karein.
   - Yeh `kaggle.json` naam ki ek small file download karega. Ise apne desktop par rakhein.

---

## 🚀 Step-by-Step Execution Guide

### Step 1: Open Google Colab & Upload Notebook
1. Browser mein [colab.research.google.com](https://colab.research.google.com) kholein.
2. **Upload** tab par click karein aur choose karein:
   `c:\Users\hp\Downloads\KrishiMitra-AI\notebooks\KrishiMitra_AI_Final.ipynb`
3. Notebook khul jayegi.

---

### Step 2: Enable Free GPU Acceleration (⚡ ZAROORI HAI)
1. Colab menu bar mein jayein: **Runtime $\to$ Change runtime type**.
2. **Hardware accelerator** dropdown mein **T4 GPU** select karein.
3. **Save** par click karein.
4. Top-right corner par **Connect** button par click karein jab tak RAM/Disk bars show na ho jayein.

---

### Step 3: Run Cells Step by Step

Har cell ko sequential order mein run karein (Shift + Enter):

#### Cell 1.1: Mount Google Drive
- Google account authorization prompt aayega $\to$ "Connect to Google Drive" par click karein.
- Yeh Google Drive par `/MyDrive/KrishiMitra_AI` folder aur saare subfolders automatically bana dega.
- Purane `krishimitra_best.keras` checkpoint ko safely preserve karega.

#### Cell 1.2: Check GPU & Dependencies
- Check karega ki T4 GPU active hai aur `ultralytics` install karega.

#### Cell 2.1 & 2.2: Test Pretrained YOLO11n (Fruit Detection)
- Pretrained `yolo11n.pt` auto-download hoga (~5.6 MB).
- Sample detection run hogi aur model permanent Drive folder mein save ho jayega.
- **Zero training required!**

#### Cell 3.1 & 3.2: Download PlantVillage & Prepare Splits
- Cell 3.1 run karte hi **"Choose Files"** ka button aayega. Apni `kaggle.json` file select karein.
- Dataset download hone ke baad Cell 3.2 Tomato, Potato aur Corn ki 17 classes ko filter karega aur clean Train/Val/Test split banayega.

#### Cell 4.1 & 4.2: Fine-Tune EfficientNet-B0 Disease Classifier
- Pretrained ImageNet weights load honge.
- Classifier head train hogi 17 classes ke liye (~12 se 15 minutes on T4 GPU).
- Best model Google Drive par permanent save hoga: `final_models/efficientnet_b0_disease_v1.pth`.
- Training aur validation curves plot honge.

#### Cell 5.1: Evaluate Model
- Independent Test set par inference run karega.
- Accuracy, Precision, Recall, F1-scores aur Confusion Matrix heatmap visualize karega.

#### Cell 6.1 & 6.2: Run Complete KrishiMitra AI Inference
- Complete pipeline load karega.
- Cell 6.2 mein apni kisi bhi photo (leaf, fruit, diseased plant) ko upload karein aur instant AI Diagnosis report dekhein!

---

## 🛠️ Common Errors & Quick Solutions

| Problem | Cause | Solution |
| :--- | :--- | :--- |
| **"No GPU detected"** | Colab runtime defaulted to CPU | Menu $\to$ Runtime $\to$ Change runtime type $\to$ Select T4 GPU. |
| **"kaggle.json not found"** | File upload cancel ho gaya ya galat naam tha | Ensure karein file ka naam exact `kaggle.json` hai aur upload complete hua. |
| **"CUDA out of memory"** | GPU memory exhausted | Cell 4.1 mein `BATCH_SIZE = 16` karke rerun karein. |
| **"Drive disconnected"** | Colab session timeout | Google Drive mounted rehta hai. Runtime restart karke direct Step 6 run karein (model pehle se Drive par saved hai!). |
