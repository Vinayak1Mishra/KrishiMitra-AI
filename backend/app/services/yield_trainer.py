"""
KrishiMitra AI - Crop Yield Prediction Model Trainer
Trains a Random Forest Regressor on agricultural yield data for MP crops.
Standardized on Indian Soil Health Card (SHC) nutrient ranges:
- Available Soil Nitrogen: 150 - 450 kg/ha
- Available Soil Phosphorus: 8 - 45 kg/ha
- Available Soil Potassium: 120 - 420 kg/ha
- Soil pH: 6.0 - 8.5
"""

import os
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_absolute_error

MODELS_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "data", "models"))
os.makedirs(MODELS_DIR, exist_ok=True)
MODEL_SAVE_PATH = os.path.join(MODELS_DIR, "yield_predict.pkl")

# Realistic MP crop average yields (Quintals per Acre)
CROP_BASELINES = {
    "Soybean": {"base_yield": 10.2, "n_target": 260, "p_target": 22, "k_target": 280, "ph_opt": 7.2},
    "Wheat": {"base_yield": 22.5, "n_target": 320, "p_target": 25, "k_target": 300, "ph_opt": 7.4},
    "Gram": {"base_yield": 8.8, "n_target": 240, "p_target": 20, "k_target": 260, "ph_opt": 7.3},
    "Corn": {"base_yield": 24.5, "n_target": 340, "p_target": 28, "k_target": 320, "ph_opt": 6.8},
    "Mustard": {"base_yield": 8.0, "n_target": 270, "p_target": 22, "k_target": 260, "ph_opt": 7.2},
    "Cotton": {"base_yield": 11.0, "n_target": 300, "p_target": 24, "k_target": 300, "ph_opt": 7.8},
}

SOIL_MULTIPLIERS = {
    "Deep Black Cotton Soil": 1.10,
    "Medium Black Soil": 1.04,
    "Alluvial Soil": 1.06,
    "Red Loamy Soil": 0.94,
    "Sandy Loam Soil": 0.88,
}

IRRIGATION_MULTIPLIERS = {
    "Full Irrigation (Tubewell/Canal)": 1.14,
    "Limited Irrigation (2-3 times)": 1.00,
    "Drip/Sprinkler Modern System": 1.18,
    "Rainfed Only (Barani)": 0.76,
}


def generate_synthetic_yield_dataset(n_samples: int = 3000) -> pd.DataFrame:
    """Generates realistic agronomic dataset matching Indian Soil Health Card trials."""
    np.random.seed(42)
    records = []

    crops = list(CROP_BASELINES.keys())
    soils = list(SOIL_MULTIPLIERS.keys())
    irrigations = list(IRRIGATION_MULTIPLIERS.keys())

    for _ in range(n_samples):
        crop = np.random.choice(crops)
        cb = CROP_BASELINES[crop]

        soil = np.random.choice(soils)
        soil_mult = SOIL_MULTIPLIERS[soil]

        irrigation = np.random.choice(irrigations)
        irr_mult = IRRIGATION_MULTIPLIERS[irrigation]

        # Standard Soil Health Card available nutrient ranges in MP
        n = np.clip(np.random.normal(270, 50), 140, 440)
        p = np.clip(np.random.normal(22, 7), 8, 45)
        k = np.clip(np.random.normal(290, 55), 130, 430)
        ph = np.clip(np.random.normal(7.3, 0.5), 6.0, 8.5)
        rainfall = np.random.uniform(500, 1050)

        # Agronomic efficiency response curve
        n_eff = min(1.15, max(0.80, (n / cb["n_target"]) ** 0.35))
        p_eff = min(1.15, max(0.80, (p / cb["p_target"]) ** 0.30))
        k_eff = min(1.10, max(0.85, (k / cb["k_target"]) ** 0.20))
        fertility_index = n_eff * p_eff * k_eff

        # pH tolerance penalty
        ph_dev = abs(ph - cb["ph_opt"])
        ph_factor = max(0.82, 1.0 - (ph_dev * 0.10))

        # Final quintals per acre
        yield_per_acre = cb["base_yield"] * soil_mult * irr_mult * fertility_index * ph_factor
        yield_per_acre += np.random.normal(0, 0.45)
        yield_per_acre = round(max(2.5, yield_per_acre), 2)

        records.append({
            "crop": crop,
            "soil_type": soil,
            "irrigation_type": irrigation,
            "nitrogen": round(n, 1),
            "phosphorus": round(p, 1),
            "potassium": round(k, 1),
            "soil_ph": round(ph, 2),
            "rainfall_mm": round(rainfall, 1),
            "yield_quintals_per_acre": yield_per_acre
        })

    return pd.DataFrame(records)


def train_and_save_yield_model():
    print("🌾 Generating agronomic dataset for Crop Yield Prediction...")
    df = generate_synthetic_yield_dataset(3500)

    # One-hot encode categorical features
    df_encoded = pd.get_dummies(df, columns=["crop", "soil_type", "irrigation_type"], drop_first=False)

    feature_cols = [c for c in df_encoded.columns if c != "yield_quintals_per_acre"]
    X = df_encoded[feature_cols]
    y = df_encoded["yield_quintals_per_acre"]

    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    print(f"🧠 Training RandomForestRegressor on {len(X_train)} training records...")
    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=16,
        min_samples_split=4,
        random_state=42,
        n_jobs=-1
    )
    model.fit(X_train, y_train)

    preds = model.predict(X_test)
    r2 = r2_score(y_test, preds)
    mae = mean_absolute_error(y_test, preds)

    print(f"✅ Yield Model Evaluation:\n   -> R2 Score: {r2:.4f} ({r2*100:.2f}% variance explained)\n   -> Mean Absolute Error: {mae:.2f} quintals/acre")

    artifact = {
        "model": model,
        "feature_cols": feature_cols,
        "r2_score": round(r2, 4),
        "mae": round(mae, 2),
        "crop_baselines": CROP_BASELINES,
        "soil_multipliers": SOIL_MULTIPLIERS,
        "irrigation_multipliers": IRRIGATION_MULTIPLIERS
    }

    joblib.dump(artifact, MODEL_SAVE_PATH)
    print(f"📦 Model saved successfully at: {MODEL_SAVE_PATH}")
    return artifact


if __name__ == "__main__":
    train_and_save_yield_model()
