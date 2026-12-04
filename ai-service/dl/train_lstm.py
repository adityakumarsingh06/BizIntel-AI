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
from sklearn.preprocessing import MinMaxScaler
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error
)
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
LOOKBACK = 30
FORECAST_DAYS = 30
EPOCHS = 50
BATCH_SIZE = 32
HIDDEN_SIZE = 64

# Load dataset
print("Loading dataset...")

df = pd.read_csv(DATASET_PATH)

df["InvoiceDate"] = pd.to_datetime(
    df["InvoiceDate"]
)

# Convert transactions into daily sales
daily_sales = (
    df.set_index("InvoiceDate")["TotalAmount"]
    .resample("D")
    .sum()
    .astype(float)
)

print("Total days:", len(daily_sales))

if len(daily_sales) < 120:
    raise ValueError("Not enough historical sales data.")

values = daily_sales.values.reshape(-1, 1)

# Chronological train-test split
split = int(len(values) * 0.8)

train_values = values[:split]

# Fit scaler only on training data
scaler = MinMaxScaler()

scaler.fit(train_values)

scaled_values = scaler.transform(values)

# Create input sequences
def create_sequences(data, lookback):

    X = []
    y = []

    for i in range(lookback, len(data)):

        X.append(data[i-lookback:i])

        y.append(data[i])

    return (
        np.array(X, dtype=np.float32),
        np.array(y, dtype=np.float32)
    )


X, y = create_sequences(
    scaled_values,
    LOOKBACK
)

train_size = split - LOOKBACK

X_train = torch.tensor(X[:train_size])
y_train = torch.tensor(y[:train_size])

X_test = torch.tensor(X[train_size:])
y_test = torch.tensor(y[train_size:])

print("Training sequences:", len(X_train))
print("Testing sequences:", len(X_test))

# DataLoader
train_dataset = TensorDataset(
    X_train,
    y_train
)

train_loader = DataLoader(
    train_dataset,
    batch_size=BATCH_SIZE,
    shuffle=True
)


# LSTM Model
class SalesLSTM(nn.Module):

    def __init__(self):

        super().__init__()

        self.lstm = nn.LSTM(
            input_size=1,
            hidden_size=HIDDEN_SIZE,
            num_layers=2,
            batch_first=True,
            dropout=0.2
        )

        self.fc = nn.Linear(
            HIDDEN_SIZE,
            1
        )

    def forward(self, x):

        output, _ = self.lstm(x)

        output = output[:, -1, :]

        return self.fc(output)


model = SalesLSTM()

criterion = nn.MSELoss()

optimizer = torch.optim.Adam(
    model.parameters(),
    lr=0.001
)

# Train model
print("\nTraining LSTM...")

loss_history = []

for epoch in range(EPOCHS):

    model.train()

    total_loss = 0

    for batch_X, batch_y in train_loader:

        optimizer.zero_grad()

        predictions = model(batch_X)

        loss = criterion(
            predictions,
            batch_y
        )

        loss.backward()

        optimizer.step()

        total_loss += loss.item() * len(batch_X)

    average_loss = total_loss / len(train_dataset)

    loss_history.append(average_loss)

    if (epoch + 1) % 5 == 0:

        print(
            f"Epoch {epoch + 1}/{EPOCHS}, "
            f"Loss: {average_loss:.6f}"
        )


# Evaluate model
model.eval()

with torch.no_grad():

    test_predictions = model(
        X_test
    ).numpy()

actual = scaler.inverse_transform(
    y_test.numpy()
).flatten()

predicted = scaler.inverse_transform(
    test_predictions
).flatten()

predicted = np.maximum(predicted, 0)

mae = mean_absolute_error(
    actual,
    predicted
)

rmse = np.sqrt(
    mean_squared_error(
        actual,
        predicted
    )
)

# Baseline: sales from seven days earlier
baseline = values[split-7:len(values)-7].flatten()

baseline_mae = mean_absolute_error(
    actual,
    baseline
)

metrics = {
    "mae": float(mae),
    "rmse": float(rmse),
    "weekly_baseline_mae": float(baseline_mae),
    "lookback": LOOKBACK,
    "forecast_days": FORECAST_DAYS,
    "epochs": EPOCHS
}

print("\nModel Evaluation:")

print("MAE:", round(mae, 2))
print("RMSE:", round(rmse, 2))
print("Weekly baseline MAE:", round(baseline_mae, 2))

# Save metrics
with open(
    OUTPUT_DIR / "lstm_metrics.json",
    "w"
) as file:

    json.dump(metrics, file, indent=4)

# Forecast next 30 days
last_sequence = scaled_values[
    -LOOKBACK:
].astype(np.float32)

future_predictions = []

model.eval()

with torch.no_grad():

    for _ in range(FORECAST_DAYS):

        sequence_tensor = torch.tensor(
            last_sequence
        ).unsqueeze(0)

        prediction = model(
            sequence_tensor
        ).item()

        # Convert to actual sales
        sales = scaler.inverse_transform(
            [[prediction]]
        )[0][0]

        sales = max(float(sales), 0.0)

        future_predictions.append(sales)

        # Scale the nonnegative prediction
        next_scaled = scaler.transform(
            [[sales]]
        )[0][0]

        last_sequence = np.vstack([
            last_sequence[1:],
            [[next_scaled]]
        ]).astype(np.float32)


# Generate future dates
future_dates = pd.date_range(
    start=daily_sales.index[-1]
    + pd.Timedelta(days=1),
    periods=FORECAST_DAYS,
    freq="D"
)

forecast_df = pd.DataFrame({
    "Date": future_dates,
    "PredictedSales": future_predictions
})

forecast_df.to_csv(
    OUTPUT_DIR / "sales_forecast.csv",
    index=False
)

# Save historical daily sales
daily_sales.rename(
    "Sales"
).to_csv(
    OUTPUT_DIR / "daily_sales.csv"
)

# Save test predictions
test_df = pd.DataFrame({
    "Date": daily_sales.index[split:],
    "ActualSales": actual,
    "PredictedSales": predicted
})

test_df.to_csv(
    OUTPUT_DIR / "lstm_test_predictions.csv",
    index=False
)

# Save model
torch.save(
    model.state_dict(),
    MODEL_DIR / "lstm_model.pth"
)

joblib.dump(
    scaler,
    MODEL_DIR / "lstm_scaler.pkl"
)

joblib.dump(
    {
        "lookback": LOOKBACK,
        "hidden_size": HIDDEN_SIZE,
        "num_layers": 2,
        "forecast_days": FORECAST_DAYS
    },
    MODEL_DIR / "lstm_metadata.pkl"
)

# Training loss graph
plt.figure(figsize=(10, 5))

plt.plot(loss_history)

plt.xlabel("Epoch")
plt.ylabel("Training Loss")
plt.title("LSTM Training Loss")
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "lstm_training_loss.png"
)

plt.close()

# Actual vs predicted graph
plt.figure(figsize=(12, 6))

plt.plot(
    daily_sales.index[split:],
    actual,
    label="Actual Sales"
)

plt.plot(
    daily_sales.index[split:],
    predicted,
    label="Predicted Sales"
)

plt.title("Actual vs Predicted Sales")
plt.xlabel("Date")
plt.ylabel("Sales (GBP)")
plt.legend()
plt.xticks(rotation=45)
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "lstm_predictions.png"
)

plt.close()

# Future forecasting graph
plt.figure(figsize=(12, 6))

plt.plot(
    daily_sales.tail(60).index,
    daily_sales.tail(60).values,
    label="Historical Sales"
)

plt.plot(
    future_dates,
    future_predictions,
    linestyle="--",
    label="Future Forecast"
)

plt.title("Next 30 Days Sales Forecast")
plt.xlabel("Date")
plt.ylabel("Sales (GBP)")
plt.legend()
plt.xticks(rotation=45)
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "sales_forecast.png"
)

plt.close()

print("\nNext 30 Days Forecast:")

print(forecast_df)

print(
    "\nPredicted Total Sales:",
    round(sum(future_predictions), 2)
)

print("\nLSTM model trained successfully!")

print("Models saved at:", MODEL_DIR)
print("Results saved at:", OUTPUT_DIR)
