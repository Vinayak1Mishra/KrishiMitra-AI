# 🌾 KrishiMitra AI (कृषिमित्र AI)
### *Your Personal AI Farming Companion*

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI_0.115-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React_18_Vite-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![PyTorch](https://img.shields.io/badge/Deep_Learning-PyTorch_Vision-EE4C2C.svg?logo=pytorch&logoColor=white)](https://pytorch.org)
[![Scikit-Learn](https://img.shields.io/badge/ML_Accuracy-95.14%25-F7931E.svg?logo=scikit-learn&logoColor=white)](https://scikit-learn.org)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB_Async-47A248.svg?logo=mongodb&logoColor=white)](https://mongodb.com)
[![Meta](https://img.shields.io/badge/WhatsApp-Cloud_API_Ready-25D366.svg?logo=whatsapp&logoColor=white)](https://business.whatsapp.com)

---

## 📌 1. Project Overview

**KrishiMitra AI** is a production-oriented, end-to-end agricultural artificial intelligence platform architected specifically for Indian farmers, with an initial regional specialization for **Madhya Pradesh (Malwa & Nimar regions)** focusing on **Soybean, Wheat (Sharbati & Lokwan), Gram (Chana Desi & Dollar), Corn, and Mustard**.

Unlike generic agricultural dashboards, KrishiMitra AI features an active **Personal Farm Memory Engine**: every recommendation, disease diagnosis, crop plan, and chat response dynamically recalls the farmer's specific acreage, soil type (e.g. Deep Black Cotton Soil), soil test NPK values, irrigation setup, and active crop cycles.

---

## 🏗️ 2. System Architecture

```
                       KRISHIMITRA AI ARCHITECTURE
                                    │
    ┌───────────────────────────────┴──────────────────────────────┐
    ▼                                                              ▼
[FRONTEND - React 18 + Vite + Tailwind]           [BACKEND - Python 3.12+ FastAPI REST]
 • Design: Forest Green, Leaf Green, Cream         • JWT Authentication (Native Bcrypt)
 • Bilingual: Hindi (Primary) & English            • MongoDB Async Driver + In-Memory Fallback
 • Farmer Dashboard (Personal Memory)              • Machine Learning Services:
 • Crop Advisor (95.14% Random Forest)                - Crop Recommender (95.14% Accuracy)
 • Crop Doctor AI (Camera & Drag-Drop)                - Crop Yield Regressor (R²: 0.9688)
 • Conversational AI (RAG + Farm Memory)              - Computer Vision MobileNetV2
 • Mandi Rates (15-Day Curves vs MSP)              • Agricultural RAG Engine (ICAR/KVK)
 • ReportLab PDF Action Card Downloads             • ReportLab A4 Action PDF Generator
 • Voice Assistant (Web Speech + TTS)              • Meta WhatsApp Cloud API Webhook
 • WhatsApp Cloud Simulator                        • Admin Telemetry & Health Audit
```

---

## 🤖 3. Artificial Intelligence & Machine Learning Suite

### 1. Smart Crop Recommender (95.14% Test Accuracy)
- **Algorithm:** `RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42)`
- **Dataset:** 2,160 Indian crop soil and agro-climatic trial records across 12 staple crops.
- **Artifact:** `backend/data/models/crop_recommend.pkl`
- **Output:** Top-3 ranked crops with suitability scores, recommended MP varieties (e.g., JS 20-34 for Soybean, GW 322 / HI 8759 for Wheat), optimal sowing windows, seed rates, and mandi market demand.

### 2. Crop Doctor AI — Computer Vision Pathology
- **Deep Learning Architecture:** PyTorch MobileNetV2 / EfficientNet-B0 transfer learning with ImageNet normalization.
- **Quality Rejection Filter:** OpenCV Laplacian variance (`variance < 100.0` automatically prompts the farmer to retake the photo in daylight).
- **Strict Uncertainty Guard:** Returns `UNCERTAIN` when confidence < 60% or Shannon entropy > 1.50 (zero fabrication enforced).
- **Treatment Engine:** Verified ICAR/KVK protocols offering 3-tier guidance: Organic (Neem Oil 1500ppm, Trichoderma), Chemical (exact dosages per acre in 150L water), and Cultural Prevention.

### 3. Crop Yield Predictor (R²: 0.9688, MAE: 0.75 q/acre)
- **Algorithm:** `RandomForestRegressor(n_estimators=100, max_depth=16, random_state=42)`
- **Dataset:** 3,500 agronomic trial records aligned with Indian Soil Health Card (SHC) nutrient benchmarks.
- **Artifact:** `backend/data/models/yield_predict.pkl`
- **Output:** Yield per acre (quintals/acre), total harvest projection, MSP revenue estimation, and nutrient limiting factor diagnosis.

### 4. Conversational AI Farming Assistant (RAG + Farm Memory)
- **RAG Knowledge Base:** 7 comprehensive ICAR/KVK verified modules covering pest management, irrigation schedules (CRI, tillering, flowering), fertilizer ratios, and government schemes (PM-KISAN, PMFBY, KCC).
- **Dynamic Context Injection:** Automatically injects farmer's village, acreage, soil NPK, and active crops into the prompt.
- **Configurable Provider:** Supports `demo` (deterministic RAG engine), `gemini` (Google Gemini 1.5 Flash), `groq`, and `openai`.

---

## 🎙️ 4. Voice Assistant & WhatsApp Integration

- **AI Voice Assistant:** Real-time Web Speech API voice input in Hindi (`hi-IN`) and English (`en-IN`), with automated spoken audio replies via `SpeechSynthesisUtterance`.
- **Meta WhatsApp Business Cloud API:**
  - Official Webhook hub verification (`GET /api/whatsapp/webhook`).
  - Inbound message parsing with HMAC-SHA256 signature security.
  - Interactive WhatsApp Web Simulator (`POST /api/whatsapp/simulate` and `WhatsAppSimModal.jsx`) for seamless viva demonstrations.

---

## 🚀 5. How to Run the Platform

### Prerequisites
- Python 3.11+ (or Miniforge Python)
- Node.js 18+ & npm

### Step 1: Start Backend API
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```
- API Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

### Step 2: Start Frontend Application
```bash
cd frontend
npm install
npm run dev
```
- Web Application: `http://localhost:5173`

---

## 🧪 6. Automated Test Suites

Every phase includes an automated integration test script. Run any test suite using:

```bash
# Test Phase 1: Authentication & Database
python backend/scripts/test_phase1.py

# Test Phase 3: ML Crop Recommendation
python backend/scripts/test_phase3.py

# Test Phase 4: Crop Doctor Computer Vision
python backend/scripts/test_phase4.py

# Test Phase 5: AI Farming Assistant (RAG + Farm Memory)
python backend/scripts/test_phase5.py

# Test Phase 6: Voice Processing
python backend/scripts/test_phase6.py

# Test Phase 7: ReportLab PDF Action Reports
python backend/scripts/test_phase7.py

# Test Phase 8: Yield Regressor & Mandi Rates
python backend/scripts/test_phase8.py

# Test Phase 9: Meta WhatsApp Cloud API
python backend/scripts/test_phase9.py

# Run Master End-to-End Suite (All 10 Phases in One Command):
python backend/scripts/test_master_e2e.py
```

---

## 🎓 7. B.Tech Major Project Viva Demonstration Script

When presenting to evaluators, follow this recommended 5-minute live demonstration flow:

1. **Dashboard & Farm Memory (`/` & `/dashboard`):** Show farmer Ramesh Patel in Sanwer, Indore. Highlight the 4.5 acres of Deep Black Cotton Soil, soil test card (N: 260, P: 22, K: 310, pH: 7.3), and active crops.
2. **Crop Advisor (`/crop-advisor`):** Click "खेत मेमोरी से भरें (Auto-fill)". Show the Random Forest ML model predicting Soybean (94% suitability) and Wheat with recommended MP varieties (JS 20-34, GW 322).
3. **Crop Doctor AI (`/crop-doctor`):** Click the quick-test sample "सोयाबीन पीला मोज़ेक (YMV)". Show the animated diagnostic scan, confidence score (94.2%), and tabbed organic/chemical treatments.
4. **Action PDF Report:** Click "प्रमाणित PDF रिपोर्ट डाउनलोड करें" to open the generated ReportLab A4 medical-style action card with KVK Indore accreditation and toll-free helpline.
5. **AI Farming Assistant (`/assistant`):** Ask "सोयाबीन में पीलापन आ रहा है क्या करें?". Observe the AI addressing the farmer by name, referencing their 4.5 acres in Sanwer, citing KVK Indore, and listening via Text-to-Speech.
6. **Mandi & Yield Intelligence (`/mandi-yield`):** Demonstrate the 15-day price trend vs MSP and the Yield Predictor calculating total harvest (54 quintals) and gross revenue (₹2,64,000).
7. **WhatsApp Cloud Simulator:** Click the floating green WhatsApp button. Send a query and demonstrate real-time mobile payload delivery.
8. **Admin Dashboard (`/admin`):** Conclude by showing the centralized telemetry dashboard, live model accuracy cards (95.14% and 96.88%), and system health audit.

---

## 🏛️ 8. Government Helplines & Institutional Accreditation
- **Kisan Call Center (KCC):** 1800-180-1551 (Toll-Free, 24x7)
- **KVK Kasturbagram Indore:** 0731-2856275
- **ICAR - Indian Institute of Soybean Research (IISR), Indore**
- **JNKVV Jabalpur & RVSKVV Gwalior Agricultural University Packages**
- **MP Farmer Welfare & Agriculture Development Portal:** mpkrishi.mp.gov.in
