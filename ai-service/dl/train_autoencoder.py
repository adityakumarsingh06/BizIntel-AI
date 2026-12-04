import pandas as pd
import numpy as np
import torch
import torch.nn as nn
import joblib
import json
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from pathlib import Path
from sklearn.preprocessing import StandardScaler
from torch.utils.data import DataLoader, TensorDataset

# Reproducibility
torch.manual_seed(42)
np.random.seed(42)

# Folder paths
BASE_DIR = Path(__file__).resolve().parents[2]

AI_DIR = BASE_DIR / "ai-service"

DATASET_PATH = BASE_DIR / "datasets" / "cleaned_retail.csv"

MODEL_DIR = AI_DIR / "models"
OUTPUT_DIR = AI_DIR / "outputs"

MODEL_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

# Configuration
EPOCHS = 30
BATCH_SIZE = 512
THRESHOLD_PERCENTILE = 99

# Load dataset
print("Loading dataset...")

df = pd.read_csv(DATASET_PATH)

df["InvoiceDate"] = pd.to_datetime(
    df["InvoiceDate"]
)

df = df.sort_values(
    "InvoiceDate"
).reset_index(drop=True)

print("Total transactions:", len(df))

# Feature engineering
df["Hour"] = df["InvoiceDate"].dt.hour

df["DayOfWeek"] = df["InvoiceDate"].dt.dayofweek

FEATURES = [
    "Quantity",
    "UnitPrice",
    "TotalAmount",
    "Hour",
    "DayOfWeek"
]

X = df[FEATURES].copy()

# Log transformation for skewed features
LOG_FEATURES = [
    "Quantity",
    "UnitPrice",
    "TotalAmount"
]

X[LOG_FEATURES] = np.log1p(
    X[LOG_FEATURES]
)

# Chronological train-validation-test split
train_end = int(len(X) * 0.70)
validation_end = int(len(X) * 0.85)

# Fit scaler only on training data
scaler = StandardScaler()

scaler.fit(X.iloc[:train_end])

X_scaled = scaler.transform(X)

X_tensor = torch.tensor(
    X_scaled,
    dtype=torch.float32
)

X_train = X_tensor[:train_end]

X_validation = X_tensor[
    train_end:validation_end
]

X_test = X_tensor[validation_end:]

print("Training transactions:", len(X_train))
print("Validation transactions:", len(X_validation))
print("Testing transactions:", len(X_test))

# DataLoader
train_dataset = TensorDataset(X_train)

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True
)


# Autoencoder neural network
class TransactionAutoencoder(nn.Module):

    def __init__(self, input_dim):

        super().__init__()

        # Encoder
        self.encoder = nn.Sequential(

            nn.Linear(input_dim, 16),

            nn.ReLU(),

            nn.Linear(16, 8),

            nn.ReLU(),

            nn.Linear(8, 2)
        )

        # Decoder
        self.decoder = nn.Sequential(

            nn.Linear(2, 8),

            nn.ReLU(),

            nn.Linear(8, 16),

            nn.ReLU(),

            nn.Linear(16, input_dim)
        )

    def forward(self, x):

        encoded = self.encoder(x)

        decoded = self.decoder(encoded)

        return decoded


# Initialize model
model = TransactionAutoencoder(
    len(FEATURES)
)

criterion = nn.MSELoss()

optimizer = torch.optim.Adam(
    model.parameters(),
    lr=0.001
)

# Model training
print("\nTraining Autoencoder...")

loss_history = []

for epoch in range(EPOCHS):

    model.train()

    total_loss = 0

    for (batch_X,) in train_loader:

        optimizer.zero_grad()

        reconstructed = model(batch_X)

        loss = criterion(
            reconstructed,
            batch_X
        )

        loss.backward()

        optimizer.step()

        total_loss += loss.item() * len(batch_X)

    average_loss = (
        total_loss / len(train_dataset)
    )

    loss_history.append(average_loss)

    print(
        f"Epoch {epoch + 1}/{EPOCHS}, "
        f"Loss: {average_loss:.6f}"
    )


# Calculate reconstruction errors
def calculate_errors(data):

    model.eval()

    errors = []

    with torch.no_grad():

        for batch in data.split(4096):

            reconstructed = model(batch)

            batch_errors = torch.mean(
                (batch - reconstructed) ** 2,
                dim=1
            )

            errors.append(
                batch_errors.numpy()
            )

    return np.concatenate(errors)


# Select threshold using validation data
validation_errors = calculate_errors(
    X_validation
)

threshold = float(
    np.percentile(
        validation_errors,
        THRESHOLD_PERCENTILE
    )
)

print("\nAnomaly Threshold:", threshold)

# Evaluate on unseen test data
test_errors = calculate_errors(X_test)

test_anomalies = test_errors > threshold

test_anomaly_rate = float(
    test_anomalies.mean() * 100
)

print(
    "Test Anomaly Rate:",
    round(test_anomaly_rate, 2),
    "%"
)

# Detect anomalies across historical dataset
all_errors = calculate_errors(
    X_tensor
)

df["ReconstructionError"] = all_errors

df["IsAnomaly"] = (
    df["ReconstructionError"] > threshold
)

df["Status"] = np.where(
    df["IsAnomaly"],
    "Anomaly",
    "Normal"
)

anomalies = df[
    df["IsAnomaly"]
].copy()

anomalies = anomalies.sort_values(
    "ReconstructionError",
    ascending=False
)

total_anomalies = len(anomalies)

anomaly_rate = (
    total_anomalies / len(df)
) * 100

# Save anomaly results
anomalies.to_csv(
    OUTPUT_DIR / "detected_anomalies.csv",
    index=False
)

df.to_csv(
    OUTPUT_DIR / "transaction_anomaly_scores.csv",
    index=False
)

# Save model
torch.save(
    model.state_dict(),
    MODEL_DIR / "autoencoder_model.pth"
)

# Save scaler
joblib.dump(
    scaler,
    MODEL_DIR / "autoencoder_scaler.pkl"
)

# Save metadata
joblib.dump(
    {
        "features": FEATURES,
        "log_features": LOG_FEATURES,
        "input_dim": len(FEATURES),
        "threshold": threshold
    },
    MODEL_DIR / "autoencoder_metadata.pkl"
)

# Save evaluation metrics
metrics = {
    "total_transactions": int(len(df)),
    "total_anomalies": int(total_anomalies),
    "anomaly_rate": float(anomaly_rate),
    "test_anomaly_rate": test_anomaly_rate,
    "threshold": threshold,
    "threshold_percentile": THRESHOLD_PERCENTILE,
    "test_mean_reconstruction_error": float(
        test_errors.mean()
    ),
    "epochs": EPOCHS
}

with open(
    OUTPUT_DIR / "autoencoder_metrics.json",
    "w"
) as file:

    json.dump(metrics, file, indent=4)

# Training loss graph
plt.figure(figsize=(10, 5))

plt.plot(loss_history)

plt.xlabel("Epoch")
plt.ylabel("Reconstruction Loss")
plt.title("Autoencoder Training Loss")

plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "autoencoder_training_loss.png"
)

plt.close()

# Reconstruction error distribution
plt.figure(figsize=(10, 5))

plt.hist(
    np.log1p(test_errors),
    bins=60,
    alpha=0.7
)

plt.axvline(
    np.log1p(threshold),
    color="red",
    linestyle="--",
    label="Anomaly Threshold"
)

plt.xlabel("Log Reconstruction Error")
plt.ylabel("Transactions")
plt.title("Anomaly Detection Threshold")
plt.legend()
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "anomaly_distribution.png"
)

plt.close()

# Normal vs anomalous transactions
plt.figure(figsize=(7, 5))

plt.bar(
    ["Normal", "Anomaly"],
    [
        len(df) - total_anomalies,
        total_anomalies
    ],
    color=["green", "red"]
)

plt.ylabel("Transactions")
plt.title("Transaction Anomaly Summary")
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "anomaly_summary.png"
)

plt.close()

# Display results
print("\nAnomaly Detection Results:")

print("Total transactions:", len(df))

print(
    "Normal transactions:",
    len(df) - total_anomalies
)

print("Anomalies:", total_anomalies)

print(
    "Anomaly rate:",
    round(anomaly_rate, 2),
    "%"
)

print("\nTop 10 Unusual Transactions:")

print(
    anomalies[
        [
            "InvoiceNo",
            "Quantity",
            "UnitPrice",
            "TotalAmount",
            "ReconstructionError"
        ]
    ].head(10)
)

print("\nAutoencoder trained successfully!")

print("Models saved at:", MODEL_DIR)
print("Results saved at:", OUTPUT_DIR)