from dataset_analysis import analyze_dataset
from typing import Any
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel, Field
from agents.workflow import run_agent
from typing import Any
import model_service as service

app = FastAPI(
    title="BizIntel AI Service",
    description="Machine Learning and Deep Learning APIs",
    version="1.0.0",
    telemetry={"logs": False}
)


# Request validation
class CustomerInput(BaseModel):

    recency: int = Field(ge=0)

    frequency: int = Field(gt=0)

    monetary: float = Field(
        ge=0,
        allow_inf_nan=False
    )


class ChurnInput(CustomerInput):

    tenure: int = Field(ge=0)


class TransactionInput(BaseModel):

    quantity: int = Field(
        gt=0,
        le=10000000
    )

    unit_price: float = Field(
        gt=0,
        le=10000000,
        allow_inf_nan=False
    )

    hour: int = Field(ge=0, le=23)

    day_of_week: int = Field(ge=0, le=6)


# Home API
@app.get("/")
def home():

    return {
        "message": "BizIntel AI Service Running",
        "version": "1.0.0"
    }


# Health API
@app.get("/health")
def health():

    return {
        "status": "healthy"
    }


# Customer segmentation prediction
@app.post("/predict/segmentation")
def segmentation(data: CustomerInput):

    return service.predict_segment(
        data.recency,
        data.frequency,
        data.monetary
    )


# Churn prediction
@app.post("/predict/churn")
def churn(data: ChurnInput):

    if data.tenure < data.recency:

        raise HTTPException(
            status_code=422,
            detail="Tenure cannot be smaller than recency"
        )

    return service.predict_churn(
        data.recency,
        data.frequency,
        data.monetary,
        data.tenure
    )


# Anomaly prediction
@app.post("/predict/anomaly")
def anomaly(data: TransactionInput):

    return service.predict_anomaly(
        data.quantity,
        data.unit_price,
        data.hour,
        data.day_of_week
    )


# Segmentation summary
@app.get("/reports/segmentation")
def segmentation_report():

    return {
        "source": "Historical demo dataset",
        "segments": service.read_csv(
            "segment_summary.csv"
        )
    }


# Customer segment report
@app.get("/reports/customers")
def customer_report(
    limit: int = Query(100, ge=1, le=1000)
):

    return service.read_csv(
        "customer_segments.csv",
        limit
    )


# Churn report
@app.get("/reports/churn")
def churn_report(
    limit: int = Query(100, ge=1, le=1000)
):

    return {
        "source": "Historical demo dataset",
        "metrics": service.read_json(
            "churn_metrics.json"
        ),
        "customers": service.read_csv(
            "churn_predictions.csv",
            limit
        )
    }


# Sales forecast report
@app.get("/reports/forecast")
def forecast_report():

    result = service.get_sales_forecast()

    result["metrics"] = service.read_json(
        "lstm_metrics.json"
    )

    return result


# Anomalies report
@app.get("/reports/anomalies")
def anomaly_report(
    limit: int = Query(100, ge=1, le=1000)
):

    return {
        "source": "Historical demo dataset",
        "metrics": service.read_json(
            "autoencoder_metrics.json"
        ),
        "anomalies": service.read_csv(
            "detected_anomalies.csv",
            limit
        )
    }
class AgentInput(BaseModel):

    question: str = Field(
        min_length=1,
        max_length=1000
    )

    business_data: dict[str, Any] = Field(
        default_factory=dict
    )
    transactions: list[dict[str, Any]] = Field(
        default_factory=list,
        max_length=50000
    )

@app.post("/agent/chat")
def agent_chat(data: AgentInput):

    try:

        return run_agent(

            data.question,

            data.business_data,

            data.transactions

        )

    except ValueError as error:

        raise HTTPException(

            status_code=400,

            detail=str(error)

        )


class DatasetAnalysisInput(BaseModel):

    transactions: list[dict[str, Any]] = Field(
        min_length=1,
        max_length=50000
    )


@app.post("/analyze/dataset")
def analyze_uploaded_dataset(
    data: DatasetAnalysisInput
):

    try:

        return analyze_dataset(
            data.transactions
        )

    except ValueError as error:

        raise HTTPException(
            status_code=400,
            detail=str(error)
        )