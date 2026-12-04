import pandas as pd
import numpy as np
import joblib
import torch
import torch.nn as nn
import json

from pathlib import Path
from functools import lru_cache

BASE_DIR = Path(__file__).resolve().parent

MODEL_DIR = BASE_DIR / "models"
OUTPUT_DIR = BASE_DIR / "outputs"


# Load models only when required
@lru_cache(maxsize=16)
def load_model(filename):

    return joblib.load(
        MODEL_DIR / filename
    )


# Read generated CSV reports
def read_csv(filename, limit=None):

    df = pd.read_csv(
        OUTPUT_DIR / filename
    )

    if limit is not None:
        df = df.head(limit)

    return json.loads(
        df.to_json(orient="records")
    )


# Read evaluation metrics
def read_json(filename):

    with open(
        OUTPUT_DIR / filename,
        "r",
        encoding="utf-8"
    ) as file:

        return json.load(file)


# 1. Customer Segmentation
def predict_segment(
    recency,
    frequency,
    monetary
):

    model = load_model(
        "kmeans_model.pkl"
    )

    scaler = load_model(
        "rfm_scaler.pkl"
    )

    metadata = load_model(
        "segmentation_metadata.pkl"
    )

    features = pd.DataFrame([{
        "Recency": recency,
        "Frequency": frequency,
        "Monetary": monetary
    }])

    features = features[
        metadata["features"]
    ]

    transformed = np.log1p(
        features
    )

    scaled = scaler.transform(
        transformed
    )

    cluster = int(
        model.predict(scaled)[0]
    )

    segment = metadata[
        "segment_names"
    ][cluster]

    return {
        "cluster": cluster,
        "segment": segment
    }


# 2. Customer Churn Prediction
def predict_churn(
    recency,
    frequency,
    monetary,
    tenure
):

    model = load_model(
        "churn_model.pkl"
    )

    metadata = load_model(
        "churn_metadata.pkl"
    )

    average_order_value = (
        monetary / frequency
    )

    features = pd.DataFrame([{
        "Recency": recency,
        "Frequency": frequency,
        "Monetary": monetary,
        "AverageOrderValue": average_order_value,
        "Tenure": tenure
    }])

    features = features[
        metadata["features"]
    ]

    probability = float(
        model.predict_proba(features)[0][1]
    )

    if probability >= 0.7:

        risk = "High Risk"

    elif probability >= 0.4:

        risk = "Medium Risk"

    else:

        risk = "Low Risk"

    return {
        "churn_probability": probability,
        "risk_percentage": round(
            probability * 100,
            2
        ),
        "risk_level": risk,
        "prediction_window_days": 60
    }


# 3. Historical LSTM Forecast
def get_sales_forecast():

    forecast = read_csv(
        "sales_forecast.csv"
    )

    total = sum(
        row["PredictedSales"]
        for row in forecast
    )

    return {
        "forecast_days": len(forecast),
        "total_predicted_sales": round(total, 2),
        "forecast": forecast,
        "source": "Historical retail dataset"
    }


# 4. Autoencoder Architecture
class TransactionAutoencoder(nn.Module):

    def __init__(self, input_dim):

        super().__init__()

        self.encoder = nn.Sequential(
            nn.Linear(input_dim, 16),
            nn.ReLU(),
            nn.Linear(16, 8),
            nn.ReLU(),
            nn.Linear(8, 2)
        )

        self.decoder = nn.Sequential(
            nn.Linear(2, 8),
            nn.ReLU(),
            nn.Linear(8, 16),
            nn.ReLU(),
            nn.Linear(16, input_dim)
        )

    def forward(self, x):

        encoded = self.encoder(x)

        return self.decoder(encoded)


@lru_cache(maxsize=1)
def load_autoencoder():

    metadata = load_model(
        "autoencoder_metadata.pkl"
    )

    model = TransactionAutoencoder(
        metadata["input_dim"]
    )

    model.load_state_dict(
        torch.load(
            MODEL_DIR / "autoencoder_model.pth",
            map_location="cpu",
            weights_only=True
        )
    )

    model.eval()

    return model


# Predict unusual transaction
def predict_anomaly(
    quantity,
    unit_price,
    hour,
    day_of_week
):

    metadata = load_model(
        "autoencoder_metadata.pkl"
    )

    scaler = load_model(
        "autoencoder_scaler.pkl"
    )

    model = load_autoencoder()

    total_amount = quantity * unit_price

    features = pd.DataFrame([{
        "Quantity": quantity,
        "UnitPrice": unit_price,
        "TotalAmount": total_amount,
        "Hour": hour,
        "DayOfWeek": day_of_week
    }])

    features = features[
        metadata["features"]
    ]

    log_features = metadata[
        "log_features"
    ]

    features[log_features] = np.log1p(
        features[log_features]
    )

    scaled = scaler.transform(
        features
    )

    tensor = torch.tensor(
        scaled,
        dtype=torch.float32
    )

    with torch.no_grad():

        reconstructed = model(tensor)

        error = float(
            torch.mean(
                (tensor - reconstructed) ** 2
            ).item()
        )

    threshold = float(
        metadata["threshold"]
    )

    is_anomaly = error > threshold

    return {
        "total_amount": round(total_amount, 2),
        "reconstruction_error": error,
        "threshold": threshold,
        "is_anomaly": is_anomaly,
        "status": (
            "Anomaly"
            if is_anomaly
            else "Normal"
        )
    }