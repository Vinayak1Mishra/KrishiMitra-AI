# 🌾 KrishiMitra AI (कृषिमित्र AI) — Viva Presentation & Demonstration Guide
### B.Tech Computer Science & Engineering Major Project

---

## 📑 Table of Contents
1. [Project Title & Problem Statement](#1-project-title--problem-statement)
2. [Key Differentiators & Technical Innovations](#2-key-differentiators--technical-innovations)
3. [End-to-End System Architecture](#3-end-to-end-system-architecture)
4. [Machine Learning & AI Models Technical Specifications](#4-machine-learning--ai-models-technical-specifications)
5. [Step-by-Step Viva Demonstration Script](#5-step-by-step-viva-demonstration-script)
6. [Top Viva Questions & Technical Defenses](#6-top-viva-questions--technical-defenses)
7. [System Execution & Verification Commands](#7-system-execution--verification-commands)

---

## 1. Project Title & Problem Statement

- **Project Title:** KrishiMitra AI (कृषिमित्र AI): Context-Aware Agricultural Decision Support & Diagnostic System with Personal Farm Memory.
- **Domain:** Artificial Intelligence, Computer Vision, Machine Learning, Full-Stack Web Development, Agricultural Informatics.
- **Geographic Specialization:** Central India / Madhya Pradesh (Malwa & Nimar regions), covering primary staple crops: **Soybean, Wheat (Sharbati/Lokwan), Gram/Chana (Desi & Dollar), Maize/Corn, and Mustard**.
- **Problem Statement:** Existing agri-tech apps act as generic search portals or static calculators. They lack **continuity of context**:
  1. They do not remember the farmer's landholding, soil test values (NPK, pH), or current crop stage.
  2. They prescribe generic chemical sprays without safety thresholds or organic alternatives.
  3. They lack multi-modal accessibility for rural farmers (voice in Hindi, WhatsApp, clinical PDF action cards).
  4. Diagnostics often hallucinate rather than rejecting low-quality, blurry leaf photos.

---

## 2. Key Differentiators & Technical Innovations

| Feature | Generic Agri-Apps | KrishiMitra AI |
| :--- | :--- | :--- |
| **Context Retention** | Stateless (must re-enter data every query) | **Personal Farm Memory Engine**: Ingests Soil Health Card (SHC), acreage, soil type, and active crops |
| **Disease Diagnosis** | Random image classification | **Computer Vision with Laplacian Blur Filter** (<100 variance rejected) + Entropy Uncertainty Guard (<60% confidence prompts verification) |
| **Treatment Guidance** | Only chemical or generic advice | **3-Tier Treatment Protocol** verified by ICAR/KVK: Organic, Chemical (exact doses/acre), Cultural Prevention |
| **Mandi Price Intelligence** | Delayed static rates | **Real-Time Modal Mandi Rates (Indore, Ujjain, Dewas, Bhopal)** vs Govt MSP with Buy/Hold/Sell advisories |
| **Accessibility** | English web portals | **Hindi Voice Assistant (Web Speech + TTS)**, **Meta WhatsApp Cloud API Webhook**, **Bilingual UI** |
| **Actionable Output** | Text on screen | **ReportLab A4 Clinical Action PDF Card** with QR verification and Kisan Call Center (1800-180-1551) integration |
| **Database Resilience** | Fails without MongoDB | **Zero-Downtime In-Memory Document Fallback** for resilient local viva demonstrations |

---

## 3. End-to-End System Architecture

```
                                  KRISHIMITRA AI
                                        │
      ┌─────────────────────────────────┴─────────────────────────────────┐
      ▼                                                                   ▼
[CLIENT TIER - React 18 + Vite]                         [APPLICATION TIER - FastAPI]
 • Bilingual Hindi/English UI                            • JWT Authentication (Bcrypt)
 • Farmer Memory Dashboard                               • Personal Farm Memory Store
 • Crop Doctor (Camera / Drag-and-Drop)                  • ML Crop Recommender (95.14%)
 • Voice Assistant Modal (Speech-to-Text & TTS)          • ML Yield Regressor (R²: 0.9688)
 • WhatsApp Web Simulator (#075E54)                      • Computer Vision Pathology (MobileNetV2)
 • Mandi Price Trends (Recharts)                         • Agricultural RAG Engine (BM25 + ICAR)
 • Clinical PDF Action Downloader                        • ReportLab A4 Document Generator
                                                         • Meta WhatsApp Cloud Webhook Hub
                                                                          │
                                                                          ▼
                                                         [DATA TIER - Hybrid Storage]
                                                          • MongoDB Motor (Async Driver)
                                                          • In-Memory Document Fallback Engine
```

---

## 4. Machine Learning & AI Models Technical Specifications

### A. Crop Recommender (`RandomForestClassifier`)
- **Algorithm:** Random Forest Ensemble (100 estimators, max depth 12).
- **Test Accuracy:** **95.14%** cross-validated.
- **Input Features:** Nitrogen (N), Phosphorus (P), Potassium (K), Soil pH, Rainfall (mm), Temperature (°C), Humidity (%).
- **Outputs:** Top-3 crops with suitability scores, recommended MP seed varieties (e.g. JS 20-34 for Soybean, GW 322 for Wheat), and sowing windows.

### B. Crop Doctor AI (`Computer Vision + Quality Guard`)
- **Neural Network:** Transfer Learning on MobileNetV2 / EfficientNet-B0 with ImageNet normalization:
  $$\text{Input: } 224 \times 224 \times 3, \quad \mu = [0.485, 0.456, 0.406], \quad \sigma = [0.229, 0.224, 0.225]$$
- **Laplacian Blur Rejection:**
  $$\text{Score} = \text{Var}(\nabla^2 I) = \frac{1}{N}\sum (L(x,y) - \bar{L})^2$$
  If $\text{Score} < 100.0$, the image is classified as blurry and rejected with a helpful prompt to retake in daylight.
- **Strict Uncertainty Guard:** If confidence $< 60\%$ or Shannon entropy $> 1.5$, outputs `UNCERTAIN` to prevent hallucinating dangerous pesticide prescriptions.

### C. Crop Yield Predictor (`RandomForestRegressor`)
- **Algorithm:** Random Forest Regressor (100 trees, max depth 16).
- **Performance:** **$R^2 = 0.9688$**, **MAE = 0.75 quintals/acre**.
- **Dataset:** 3,500 agro-climatic trial records aligned with Indian Soil Health Card (SHC) guidelines.
- **Outputs:** Expected yield per acre, gross farm harvest, MSP guaranteed revenue, and limiting nutrient diagnosis.

### D. Agricultural RAG & Farming Assistant
- **Knowledge Base:** 7 curated ICAR / KVK knowledge topics (pest control, fertilizer balancing, irrigation scheduling, government schemes).
- **Retrieval:** TF-IDF / BM25 token matching with farm memory injection.
- **Response Structure:** Ram-Ram greeting with farmer name, village, acreage context, followed by structured step-by-step guidance.

---

## 5. Step-by-Step Viva Demonstration Script

During your viva, follow this exact 8-step sequence:

1. **Step 1: System Health & Resilience (Phase 1)**
   - Open Swagger docs at `http://localhost:8000/docs`.
   - Call `GET /api/health` — highlight that the system runs smoothly with or without a MongoDB server thanks to the in-memory fallback.

2. **Step 2: Farmer Registration & Authentication (Phase 2)**
   - Open the web interface at `http://localhost:5173`.
   - Register a farmer: *Ramesh Patel*, Mobile: *9826012345*, Village: *Sanwer, Indore*.
   - Point out secure JWT token generation and bcrypt password hashing.

3. **Step 3: Personal Farm Memory (Phase 3)**
   - Enter farm details: 4.5 Acres, Deep Black Cotton Soil, Soil Test: N=260, P=22, K=310, pH=7.3.
   - Show how the dashboard retains this state as the farmer's persistent context.

4. **Step 4: Smart Crop Advisor (Phase 4)**
   - Navigate to **Crop Advisor**. The form auto-fills from the farmer's soil memory!
   - Click "फसल अनुशंसा प्राप्त करें" — show the 95.14% Random Forest recommendation with recommended MP varieties and sowing windows.

5. **Step 5: Crop Doctor AI & PDF Action Report (Phases 5 & 7)**
   - Navigate to **Crop Doctor**. Upload a leaf image (e.g., Soybean Rust or Healthy Leaf).
   - Show the instant pathology diagnosis, confidence score, and 3-tier treatment advice (Organic, Chemical, Cultural).
   - Click **"डाउनलोड उपचार रिपोर्ट (PDF)"** — open the generated A4 clinical action card with KVK advice and Kisan Helpline.

6. **Step 6: Mandi Rates & Yield Prediction (Phase 8)**
   - Navigate to **Mandi & Yield**.
   - Show live MP APMC mandi prices (Indore, Ujjain, Dewas) plotted against government MSP.
   - Run the Yield Predictor — show predicted yield in quintals/acre, total harvest, and MSP revenue calculation.

7. **Step 7: Conversational AI & Hindi Voice Assistant (Phases 5 & 6)**
   - Click the green microphone floating button or open **AI Assistant**.
   - Ask in Hindi: *"सोयाबीन में पीला मोज़ेक रोग के उपचार के लिए क्या करें?"*
   - Observe the assistant addressing the farmer by name, mentioning their 4.5-acre Sanwer farm, citing ICAR/KVK sources, and speaking the response aloud.

8. **Step 8: Meta WhatsApp Simulator (Phase 9)**
   - Click the floating WhatsApp button to open the authentic WhatsApp UI (`#075E54`).
   - Click quick test chips like *"Mandi Rate Indore"* or *"Soil Health Advice"*.
   - Show the inbound webhook processing and immediate simulated WhatsApp reply.

---

## 6. Top Viva Questions & Technical Defenses

### Q1: Why did you use Random Forest instead of a Deep Neural Network for Crop Recommendation?
> **Answer:** Tabular agricultural data with numerical features (N, P, K, pH, rainfall, temperature) has complex non-linear feature interactions and threshold effects (e.g., soil pH $< 5.5$ induces aluminum toxicity regardless of high NPK). Random Forest handles non-linear tabular interactions without requiring massive datasets, prevents overfitting via bagging, provides feature importance metrics, and achieved **95.14% accuracy** with sub-millisecond inference time on CPU.

### Q2: What prevents your disease detection model from prescribing toxic chemicals on poor photos?
> **Answer:** We implemented a two-stage quality and safety guard:
> 1. **Laplacian Blur Filter:** We compute the variance of the Laplacian of the leaf image. If variance $< 100$, it is flagged as blurry and rejected before model inference.
> 2. **Entropy Uncertainty Guard:** If the softmax probability distribution across classes is flat (confidence $< 60\%$ or Shannon entropy $> 1.5$), the system outputs an `UNCERTAIN` classification and advises consulting the local KVK or Kisan Call Center (1800-180-1551) rather than guessing.

### Q3: How does your AI Assistant know about the farmer's specific field without retraining?
> **Answer:** We use **Dynamic Context Injection (RAG + Prompt Engineering)**. When a query is received, the backend fetches the authenticated farmer's active farm profile from the database (acreage, soil NPK, active crops, village). This profile is injected as structured system context alongside relevant retrieved chunks from our verified ICAR/KVK knowledge base, enabling personalized responses without model fine-tuning.

### Q4: How is WhatsApp integration implemented without paying commercial WhatsApp fees?
> **Answer:** We implemented a dual-mode architecture:
> 1. A standard Meta Cloud API webhook hub (`/api/whatsapp/webhook`) complying with Meta's HMAC-SHA256 signature verification and payload specification.
> 2. An interactive WhatsApp Web Simulator (`/api/whatsapp/simulate` + `WhatsAppSimModal.jsx`) that reproduces the exact messaging flow, read receipts, and response payload formatting directly in the browser for testing and evaluation.

### Q5: What happens if MongoDB goes down during the viva demonstration?
> **Answer:** The system features an **In-Memory Document Fallback Engine** (`fallback_db.py`). If the MongoDB connection times out after 2.5 seconds, the application automatically switches to an in-memory document store supporting CRUD operations, regex filtering, and sort orders. The API and UI remain 100% operational with zero user-facing errors.

---

## 7. System Execution & Verification Commands

### One-Click Launch
- **Start All Services:** Double-click `start_krishimitra.bat`
- **Run Automated Test Suite:** Double-click `run_tests.bat`

### Manual CLI Execution
```powershell
# 1. Start Backend API (FastAPI on Port 8000)
cd backend
python run.py

# 2. Start Frontend UI (Vite on Port 5173)
cd frontend
npm run dev

# 3. Run Master End-to-End Verification (All 11 Phases)
python backend/scripts/test_master_e2e.py
```
