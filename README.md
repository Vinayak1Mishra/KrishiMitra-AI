# KrishiMitra AI (कृषिमित्र)

A Hindi-first farming companion for Madhya Pradesh. It brings a farmer's soil test, crops and local weather together and gives advice in Hindi or English, typed or spoken.

**Live demo:** _add your Vercel link here_ (press "डेमो खेत खोलें" to look around without an account)

## What it does

| Page | What it does | How it works |
|---|---|---|
| My farm | Land, soil card, crops and today's field advice | FastAPI + MongoDB |
| Crop advice | Three crops for the season, ranked for your soil | Random Forest (ONNX) |
| Leaf check | Signs of disease from a photo, treatment, PDF in Hindi or English | Leaf colour measurement, or Gemini vision with an API key |
| Produce count | Counts fruit, ripeness, weight estimate | YOLOv8n (ONNX) + hue |
| Mandi prices | 15-day chart and gap to the support price (MSP) | Official MSP, **sample** mandi prices |
| Yield | Quintals per acre, and what irrigation would change | Random Forest (ONNX) |
| Weather | 7-day forecast with spray and irrigation advice | Open-Meteo, no key needed |
| Assistant | Text and voice answers that use your farm record | Knowledge base lookup, or Gemini, Groq or OpenAI with a key |

**Stack:** React 18, Vite, Tailwind, Recharts, FastAPI, MongoDB, ONNX Runtime, ReportLab.

## Known limits

- The crop model (95.1% test accuracy) and yield model (R² 0.97) are trained on **simulated** data, so those scores do not measure real fields.
- Without an API key, the leaf check measures colour. It is a first screening, not a trained disease classifier.
- Mandi prices are sample data. MSP values are official: Kharif 2026-27 and Rabi 2027-28.

## Run it on your computer

Needs Python 3.12 and Node 20.19 or newer.

```bash
# Terminal 1: API on http://localhost:8000 (docs at /api/docs)
cd backend
pip install -r requirements.txt
python run.py

# Terminal 2: website on http://localhost:5173
cd frontend
npm install
npm run dev
```

On Windows, `start_krishimitra.bat` starts both after the installs. Tests: `cd backend && python -m pytest`

## Deploy on Vercel

The website and the API deploy together as one project. `vercel.json` has all the settings.

1. Push this folder to GitHub.
2. On vercel.com choose **Add New > Project** and import the repository.
3. Leave every setting as it is, with Root Directory `./`, and press **Deploy**.

This gives a working demo. New sign-ups stay off and demo edits reset now and then, because there is no database yet.

### Optional: real accounts

1. Create a free MongoDB Atlas cluster and allow access from `0.0.0.0/0` under Network Access (Vercel has no fixed IP).
2. In Vercel, open **Settings > Environment Variables** and add:
   - `MONGODB_URL`: your Atlas connection string
   - `JWT_SECRET_KEY`: the output of `python -c "import secrets; print(secrets.token_hex(32))"`
3. Redeploy. The API refuses to start if a database is set without `JWT_SECRET_KEY`.

### Optional: AI answers and leaf photos

Add `LLM_PROVIDER` = `gemini` and `LLM_API_KEY` = your key, then redeploy.

## Retrain the models

```bash
cd backend
pip install -r requirements-train.txt
python app/services/crop_trainer.py
python app/services/yield_trainer.py
python scripts/export_onnx.py
```
