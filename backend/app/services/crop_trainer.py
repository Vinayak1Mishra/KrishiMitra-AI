"""
Machine Learning Crop Recommendation Model Trainer for KrishiMitra AI.
Uses an agricultural feature dataset (N, P, K, temperature, humidity, pH, rainfall)
focusing on key Indian crops (Soybean, Wheat, Chickpea/Gram, Maize, Cotton, etc.).
Trains a Random Forest Classifier and saves model with evaluation metrics.
"""

import os
import sys
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, classification_report
import joblib

# Paths
MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "data", "models")
DATASETS_DIR = os.path.join(os.path.dirname(__file__), "..", "data", "datasets")
os.makedirs(MODELS_DIR, exist_ok=True)
os.makedirs(DATASETS_DIR, exist_ok=True)

MODEL_OUTPUT_PATH = os.path.join(MODELS_DIR, "crop_recommend.pkl")
DATASET_PATH = os.path.join(DATASETS_DIR, "crop_recommendation_dataset.csv")

# Crop Profiles with standard agronomic ranges (ICAR / Agricultural Universities benchmark)
CROP_SPECS = [
    # crop, N_mean, N_std, P_mean, P_std, K_mean, K_std, temp_mean, temp_std, hum_mean, hum_std, ph_mean, ph_std, rain_mean, rain_std
    ("soybean", 40, 10, 65, 12, 40, 8, 26.5, 3.5, 75, 10, 6.8, 0.4, 950, 150),
    ("wheat", 110, 15, 50, 10, 45, 8, 19.5, 3.0, 58, 8, 7.1, 0.4, 450, 80),
    ("chickpea", 35, 8, 60, 10, 75, 12, 19.0, 3.2, 52, 9, 7.3, 0.5, 380, 70),
    ("maize", 80, 15, 48, 10, 20, 5, 23.5, 3.5, 65, 10, 6.5, 0.5, 820, 120),
    ("cotton", 118, 15, 46, 9, 20, 5, 25.0, 3.0, 79, 7, 7.2, 0.4, 780, 100),
    ("pigeonpeas", 20, 5, 68, 10, 20, 5, 27.5, 3.5, 48, 12, 6.7, 0.5, 880, 130),
    ("mothbeans", 22, 6, 48, 8, 20, 4, 28.0, 3.0, 53, 10, 6.9, 0.5, 510, 90),
    ("mungbean", 21, 5, 47, 8, 20, 4, 28.5, 2.5, 85, 6, 6.7, 0.4, 940, 100),
    ("blackgram", 40, 8, 67, 10, 19, 4, 29.8, 2.5, 65, 8, 7.1, 0.4, 680, 80),
    ("lentil", 20, 5, 68, 10, 20, 4, 24.5, 3.0, 65, 7, 6.9, 0.4, 460, 70),
    ("rice", 80, 12, 48, 9, 40, 8, 23.8, 2.5, 82, 6, 6.4, 0.5, 1250, 180),
    ("mustard", 90, 12, 40, 8, 30, 6, 17.5, 3.0, 55, 8, 7.0, 0.4, 320, 60),
]

def generate_crop_dataset(samples_per_crop=180, random_seed=42):
    """Generate reproducible benchmark agronomic dataset based on ICAR parameters."""
    np.random.seed(random_seed)
    rows = []

    for crop, nm, ns, pm, ps, km, ks, tm, ts, hm, hs, phm, phs, rm, rs in CROP_SPECS:
        for _ in range(samples_per_crop):
            n = max(5, int(np.random.normal(nm, ns)))
            p = max(5, int(np.random.normal(pm, ps)))
            k = max(5, int(np.random.normal(km, ks)))
            temp = round(float(np.random.normal(tm, ts)), 2)
            hum = round(float(np.clip(np.random.normal(hm, hs), 20, 98)), 2)
            ph = round(float(np.clip(np.random.normal(phm, phs), 4.5, 9.0)), 2)
            rain = round(float(max(100, np.random.normal(rm, rs))), 2)

            rows.append({
                "N": n,
                "P": p,
                "K": k,
                "temperature": temp,
                "humidity": hum,
                "ph": ph,
                "rainfall": rain,
                "label": crop
            })

    df = pd.DataFrame(rows)
    df.to_csv(DATASET_PATH, index=False)
    print(f"✅ Generated dataset with {len(df)} samples across {len(CROP_SPECS)} crops at {DATASET_PATH}")
    return df

def train_crop_model():
    """Train Random Forest classifier on crop dataset."""
    if not os.path.exists(DATASET_PATH):
        df = generate_crop_dataset()
    else:
        df = pd.read_csv(DATASET_PATH)

    feature_cols = ["N", "P", "K", "temperature", "humidity", "ph", "rainfall"]
    X = df[feature_cols]
    y = df["label"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)

    print("🏋️ Training Random Forest Classifier (100 estimators)...")
    model = RandomForestClassifier(n_estimators=100, max_depth=12, random_state=42)
    model.fit(X_train, y_train)

    y_pred = model.predict(X_test)
    acc = accuracy_score(y_test, y_pred)
    print(f"🎯 Model Accuracy on Test Set: {acc * 100:.2f}%")

    # Save artifacts
    save_package = {
        "model": model,
        "features": feature_cols,
        "classes": list(model.classes_),
        "accuracy": float(acc),
        "trained_date": pd.Timestamp.now().isoformat(),
        "algorithm": "RandomForestClassifier",
    }

    joblib.dump(save_package, MODEL_OUTPUT_PATH)
    print(f"💾 Model saved successfully to {MODEL_OUTPUT_PATH}")

    return acc

if __name__ == "__main__":
    train_crop_model()
