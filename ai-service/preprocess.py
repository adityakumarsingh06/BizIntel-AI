import pandas as pd
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

input_file = BASE_DIR / "datasets" / "Online Retail.xlsx"
output_file = BASE_DIR / "datasets" / "cleaned_retail.csv"

print("Loading dataset...")

df = pd.read_excel(input_file)

print("Original rows:", len(df))

# Remove missing values
df = df.dropna(subset=[
    "CustomerID",
    "Description",
    "InvoiceDate",
    "StockCode",
    "InvoiceNo",
    "Country"
])

# Remove duplicate rows
df = df.drop_duplicates()

# Remove cancelled orders
df = df[
    ~df["InvoiceNo"].astype(str).str.startswith("C")
]

# Remove invalid quantities and prices
df = df[df["Quantity"] > 0]
df = df[df["UnitPrice"] > 0]

# Convert data types
df["CustomerID"] = df["CustomerID"].astype(int)

df["InvoiceDate"] = pd.to_datetime(
    df["InvoiceDate"],
    errors="coerce"
)

df = df.dropna(subset=["InvoiceDate"])

# Clean product names
df["Description"] = df["Description"].str.strip()

# Calculate revenue
df["TotalAmount"] = (
    df["Quantity"] * df["UnitPrice"]
).round(4)

# Standardize date format
df["InvoiceDate"] = df["InvoiceDate"].dt.strftime(
    "%Y-%m-%d %H:%M:%S"
)

# Save cleaned CSV
df.to_csv(output_file, index=False)

# Save smaller dataset for upload testing
df.head(10000).to_csv(
    BASE_DIR / "datasets" / "sample_retail.csv",
    index=False
)

print("Cleaned rows:", len(df))
print("Total customers:", df["CustomerID"].nunique())
print("Total products:", df["StockCode"].nunique())

print("Data cleaning completed!")
print("Saved at:", output_file)

print(df.head())