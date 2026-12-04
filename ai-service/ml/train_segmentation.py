import pandas as pd
import numpy as np
import joblib
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

from pathlib import Path
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import silhouette_score

# Folder paths
BASE_DIR = Path(__file__).resolve().parents[2]

DATASET_PATH = BASE_DIR / "datasets" / "cleaned_retail.csv"

AI_DIR = BASE_DIR / "ai-service"

MODEL_DIR = AI_DIR / "models"
OUTPUT_DIR = AI_DIR / "outputs"

MODEL_DIR.mkdir(exist_ok=True)
OUTPUT_DIR.mkdir(exist_ok=True)

print("Loading dataset...")

df = pd.read_csv(DATASET_PATH)

df["InvoiceDate"] = pd.to_datetime(
    df["InvoiceDate"]
)

print("Total transactions:", len(df))

# Reference date
reference_date = (
    df["InvoiceDate"].max()
    + pd.Timedelta(days=1)
)

# RFM Feature Engineering
rfm = df.groupby("CustomerID").agg(
    Recency=(
        "InvoiceDate",
        lambda x: (reference_date - x.max()).days
    ),
    Frequency=("InvoiceNo", "nunique"),
    Monetary=("TotalAmount", "sum")
).reset_index()

print("\nRFM Data:")
print(rfm.head())

features = [
    "Recency",
    "Frequency",
    "Monetary"
]

X = rfm[features]

# Reduce skewness
X_log = np.log1p(X)

# Feature scaling
scaler = StandardScaler()

X_scaled = scaler.fit_transform(X_log)

# Elbow method
inertias = []

k_values = range(2, 9)

for k in k_values:

    model = KMeans(
        n_clusters=k,
        random_state=42,
        n_init=10
    )

    model.fit(X_scaled)

    inertias.append(model.inertia_)

# Save Elbow graph
plt.figure(figsize=(8, 5))

plt.plot(
    list(k_values),
    inertias,
    marker="o"
)

plt.xlabel("Number of Clusters")
plt.ylabel("Inertia")
plt.title("K-Means Elbow Method")
plt.grid(True)
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "elbow.png"
)

plt.close()

# Train final model
kmeans = KMeans(
    n_clusters=4,
    random_state=42,
    n_init=10
)

rfm["Cluster"] = kmeans.fit_predict(
    X_scaled
)

# Model evaluation
score = silhouette_score(
    X_scaled,
    rfm["Cluster"]
)

print("\nSilhouette Score:", round(score, 4))

# Cluster summary
summary = rfm.groupby("Cluster").agg(
    Customers=("CustomerID", "count"),
    Recency=("Recency", "mean"),
    Frequency=("Frequency", "mean"),
    Monetary=("Monetary", "mean")
).round(2)

# Rank clusters by combined RFM performance
quality = (
    summary["Monetary"].rank()
    + summary["Frequency"].rank()
    + summary["Recency"].rank(ascending=False)
)

ranked_clusters = quality.sort_values(
    ascending=False
).index.tolist()

segment_names = {
    ranked_clusters[0]: "High Value",
    ranked_clusters[1]: "Regular",
    ranked_clusters[2]: "Occasional",
    ranked_clusters[3]: "Low Engagement"
}

rfm["Segment"] = rfm["Cluster"].map(
    segment_names
)

summary["Segment"] = summary.index.map(
    segment_names
)

# Save trained model
joblib.dump(
    kmeans,
    MODEL_DIR / "kmeans_model.pkl"
)

joblib.dump(
    scaler,
    MODEL_DIR / "rfm_scaler.pkl"
)

joblib.dump(
    {
        "features": features,
        "reference_date": reference_date,
        "log_transform": True,
        "segment_names": segment_names
    },
    MODEL_DIR / "segmentation_metadata.pkl"
)

# Save customer predictions
rfm.to_csv(
    OUTPUT_DIR / "customer_segments.csv",
    index=False
)

summary.to_csv(
    OUTPUT_DIR / "segment_summary.csv"
)

# Save customer cluster graph
plt.figure(figsize=(10, 6))

for segment in rfm["Segment"].unique():

    group = rfm[
        rfm["Segment"] == segment
    ]

    plt.scatter(
        group["Frequency"],
        group["Monetary"],
        label=segment,
        alpha=0.6
    )

plt.xscale("log")
plt.yscale("log")

plt.xlabel("Purchase Frequency")
plt.ylabel("Customer Spending (GBP)")
plt.title("Customer Segmentation")
plt.legend()
plt.tight_layout()

plt.savefig(
    OUTPUT_DIR / "customer_clusters.png"
)

plt.close()

print("\nCluster Summary:")
print(summary)

print("\nTotal Customers:", len(rfm))

print("\nModel trained successfully!")

print("Models saved at:", MODEL_DIR)
print("Results saved at:", OUTPUT_DIR)
