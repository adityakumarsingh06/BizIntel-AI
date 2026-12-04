import pandas as pd
import numpy as np
import joblib
import json
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from pathlib import Path

from sklearn.ensemble import RandomForestClassifier

from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
    classification_report,
    ConfusionMatrixDisplay
)

# Folder paths
BASE_DIR = Path(__file__).resolve().parents[2]

AI_DIR = BASE_DIR / "ai-service"

DATASET_PATH = BASE_DIR / "datasets" / "cleaned_retail.csv"

MODEL_DIR = AI_DIR / "models"
OUTPUT_DIR = AI_DIR / "outputs"

MODEL_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

# Load dataset
print("Loading dataset...")

df = pd.read_csv(DATASET_PATH)

df["InvoiceDate"] = pd.to_datetime(
    df["InvoiceDate"]
)

df = df.sort_values("InvoiceDate")

print("Total transactions:", len(df))

FEATURES = [
    "Recency",
    "Frequency",
    "Monetary",
    "AverageOrderValue",
    "Tenure"
]

# Build customer features using past transactions
def create_features(cutoff):

    history = df[
        df["InvoiceDate"] < cutoff
    ]

    customer_data = history.groupby(
        "CustomerID"
    ).agg(
        LastPurchase=("InvoiceDate", "max"),
        FirstPurchase=("InvoiceDate", "min"),
        Frequency=("InvoiceNo", "nunique"),
        Monetary=("TotalAmount", "sum")
    ).reset_index()

    customer_data["Recency"] = (
        cutoff - customer_data["LastPurchase"]
    ).dt.days

    customer_data["Tenure"] = (
        cutoff - customer_data["FirstPurchase"]
    ).dt.days

    customer_data["AverageOrderValue"] = (
        customer_data["Monetary"]
        / customer_data["Frequency"]
    )

    return customer_data[
        ["CustomerID"] + FEATURES
    ].copy()


# Generate churn labels
def create_labeled_data(cutoff):

    customer_data = create_features(cutoff)

    future_end = cutoff + pd.Timedelta(days=60)

    future = df[
        (df["InvoiceDate"] >= cutoff)
        & (df["InvoiceDate"] < future_end)
    ]

    active_customers = future["CustomerID"].unique()

    customer_data["Churn"] = (
        ~customer_data["CustomerID"].isin(
            active_customers
        )
    ).astype(int)

    return customer_data


# Time-based train and test split
end_date = df["InvoiceDate"].max()

test_cutoff = end_date - pd.Timedelta(days=60)

train_cutoff = test_cutoff - pd.Timedelta(days=60)

train_data = create_labeled_data(train_cutoff)

test_data = create_labeled_data(test_cutoff)

print("\nTraining customers:", len(train_data))
print("Testing customers:", len(test_data))

print("\nTraining churn distribution:")
print(train_data["Churn"].value_counts())

# Input and output variables
X_train = train_data[FEATURES]
y_train = train_data["Churn"]

X_test = test_data[FEATURES]
y_test = test_data["Churn"]

if y_train.nunique() < 2 or y_test.nunique() < 2:
    raise ValueError(
        "Both churn classes are required in training and testing data."
    )

# Train Random Forest
print("\nTraining Random Forest...")

model = RandomForestClassifier(
    n_estimators=200,
    max_depth=12,
    min_samples_leaf=5,
    class_weight="balanced",
    random_state=42,
    n_jobs=-1
)

model.fit(X_train, y_train)

# Test predictions
y_pred = model.predict(X_test)

y_prob = model.predict_proba(X_test)[:, 1]

# Evaluate model
metrics = {
    "accuracy": float(
        accuracy_score(y_test, y_pred)
    ),
    "precision": float(
        precision_score(y_test, y_pred, zero_division=0)
    ),
    "recall": float(
        recall_score(y_test, y_pred, zero_division=0)
    ),
    "f1_score": float(
        f1_score(y_test, y_pred, zero_division=0)
    ),
    "roc_auc": float(
        roc_auc_score(y_test, y_prob)
    )
}

print("\nModel Performance:")

for name, value in metrics.items():
    print(f"{name}: {value:.4f}")

print("\nClassification Report:")

print(
    classification_report(
        y_test,
        y_pred,
        zero_division=0
    )
)

# Save evaluation metrics
with open(
    OUTPUT_DIR / "churn_metrics.json",
    "w"
) as file:

    json.dump(metrics, file, indent=4)

# Confusion matrix
ConfusionMatrixDisplay.from_predictions(
    y_test,
    y_pred,
    display_labels=["Active", "Inactive"],
    cmap="Blues"
)

plt.title("Customer Churn Confusion Matrix")

plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "churn_confusion_matrix.png"
)

plt.close()

# Feature importance
importance = pd.Series(
    model.feature_importances_,
    index=FEATURES
).sort_values()

importance.plot(
    kind="barh",
    figsize=(8, 5)
)

plt.title("Random Forest Feature Importance")

plt.xlabel("Importance")

plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "churn_feature_importance.png"
)

plt.close()

# Save trained model
joblib.dump(
    model,
    MODEL_DIR / "churn_model.pkl"
)

joblib.dump(
    {
        "features": FEATURES,
        "prediction_window_days": 60,
        "train_cutoff": train_cutoff,
        "test_cutoff": test_cutoff
    },
    MODEL_DIR / "churn_metadata.pkl"
)

# Generate predictions at latest dataset date
prediction_date = end_date + pd.Timedelta(seconds=1)

latest_customers = create_features(
    prediction_date
)

latest_customers["ChurnProbability"] = (
    model.predict_proba(
        latest_customers[FEATURES]
    )[:, 1]
)

latest_customers["ChurnPrediction"] = (
    model.predict(
        latest_customers[FEATURES]
    )
)

# Assign risk categories
latest_customers["RiskLevel"] = np.where(
    latest_customers["ChurnProbability"] >= 0.7,
    "High Risk",
    np.where(
        latest_customers["ChurnProbability"] >= 0.4,
        "Medium Risk",
        "Low Risk"
    )
)

latest_customers = latest_customers.sort_values(
    "ChurnProbability",
    ascending=False
)

latest_customers.to_csv(
    OUTPUT_DIR / "churn_predictions.csv",
    index=False
)

print("\nRisk Distribution:")

print(
    latest_customers["RiskLevel"].value_counts()
)

print("\nTop 10 High Risk Customers:")

print(
    latest_customers[
        [
            "CustomerID",
            "ChurnProbability",
            "RiskLevel"
        ]
    ].head(10)
)

print("\nRandom Forest trained successfully!")

print("Models saved at:", MODEL_DIR)
print("Results saved at:", OUTPUT_DIR)