import pandas as pd

import model_service as service

from collections import Counter


def analyze_dataset(transactions):

    if not transactions:
        raise ValueError("No transactions available")

    df = pd.DataFrame(transactions)

    # Convert columns into correct data types

    df["invoice_date"] = pd.to_datetime(
        df["invoice_date"],
        errors="coerce"
    )

    df["quantity"] = pd.to_numeric(
        df["quantity"],
        errors="coerce"
    )

    df["unit_price"] = pd.to_numeric(
        df["unit_price"],
        errors="coerce"
    )

    # Remove invalid records

    df = df.dropna(subset=[
        "invoice_date",
        "quantity",
        "unit_price",
        "invoice_no"
    ])

    df = df[
        (df["quantity"] > 0) &
        (df["unit_price"] > 0)
    ].copy()

    if df.empty:
        raise ValueError("No valid transactions")

    # Calculate transaction revenue

    df["total_amount"] = (
        df["quantity"] * df["unit_price"]
    )

    reference_date = (
        df["invoice_date"].max()
        + pd.Timedelta(days=1)
    )

    # Customer Feature Engineering

    customer_df = df.dropna(
        subset=["customer_id"]
    )

    rfm = customer_df.groupby(
        "customer_id"
    ).agg(

        Recency=(
            "invoice_date",
            lambda dates:
                (reference_date - dates.max()).days
        ),

        Frequency=(
            "invoice_no",
            "nunique"
        ),

        Monetary=(
            "total_amount",
            "sum"
        ),

        Tenure=(
            "invoice_date",
            lambda dates:
                (reference_date - dates.min()).days
        )

    ).reset_index()

    total_customers = len(rfm)

    # Limit synchronous processing to 500 customers

    rfm = rfm.sort_values(
        "Monetary",
        ascending=False
    ).head(500)

    customer_results = []

    # Customer Segmentation and Churn

    for row in rfm.itertuples(index=False):

        recency = int(row.Recency)

        frequency = int(row.Frequency)

        monetary = float(row.Monetary)

        tenure = int(row.Tenure)

        segment = service.predict_segment(
            recency,
            frequency,
            monetary
        )

        churn = service.predict_churn(
            recency,
            frequency,
            monetary,
            tenure
        )

        customer_results.append({

            "customer_id": str(row.customer_id),

            "recency": recency,

            "frequency": frequency,

            "monetary": round(monetary, 2),

            "tenure": tenure,

            "segment": segment["segment"],

            "cluster": segment["cluster"],

            "churn_probability":
                float(churn["churn_probability"]),

            "risk_level": churn["risk_level"]

        })

    # Analyze latest 1000 transactions

    sample = df.sort_values(
        "invoice_date",
        ascending=False
    ).head(1000)

    anomaly_results = []

    for row in sample.itertuples(index=False):

        prediction = service.predict_anomaly(

            int(row.quantity),

            float(row.unit_price),

            int(row.invoice_date.hour),

            int(row.invoice_date.dayofweek)

        )

        if prediction["is_anomaly"]:

            anomaly_results.append({

                "invoice_no": str(row.invoice_no),

                "quantity": int(row.quantity),

                "unit_price": float(row.unit_price),

                "total_amount": float(row.total_amount),

                "reconstruction_error":
                    float(
                        prediction["reconstruction_error"]
                    ),

                "status": "Unusual"

            })

    # Customer Segment Summary

    segment_counts = Counter(

        customer["segment"]

        for customer in customer_results

    )

    # Customer Risk Summary

    risk_counts = Counter(

        customer["risk_level"]

        for customer in customer_results

    )

    high_risk_customers = [

        customer

        for customer in customer_results

        if customer["risk_level"].lower()
        == "high risk"

    ]

    customer_results.sort(

        key=lambda item:
            item["churn_probability"],

        reverse=True

    )

    anomaly_results.sort(

        key=lambda item:
            item["reconstruction_error"],

        reverse=True

    )

    anomaly_rate = (

        len(anomaly_results) / len(sample) * 100

        if len(sample) > 0 else 0

    )

    return {

        "source": "Uploaded user dataset",

        "reference_date":
            reference_date.strftime("%Y-%m-%d"),

        "summary": {

            "total_transactions": len(df),

            "total_customers": total_customers,

            "analyzed_customers":
                len(customer_results),

            "analyzed_transactions": len(sample),

            "total_revenue":
                round(float(df["total_amount"].sum()), 2),

            "high_risk_customers":
                len(high_risk_customers),

            "detected_anomalies":
                len(anomaly_results),

            "anomaly_rate":
                round(anomaly_rate, 2)

        },

        "segments": [

            {
                "name": name,
                "value": count
            }

            for name, count
            in segment_counts.items()

        ],

        "risk_distribution": [

            {
                "name": name,
                "value": count
            }

            for name, count
            in risk_counts.items()

        ],

        "customers": customer_results,

        "anomalies": anomaly_results

    }