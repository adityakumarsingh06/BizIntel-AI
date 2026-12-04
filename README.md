# BizIntel AI

**AI-Powered Business Intelligence and Predictive Analytics Platform**

![React](https://img.shields.io/badge/React-Frontend-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=nodedotjs&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-AI%20Service-009688?logo=fastapi&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-Deep%20Learning-EE4C2C?logo=pytorch&logoColor=white)
![LangGraph](https://img.shields.io/badge/LangGraph-Agentic%20AI-1C3C3C)

## Overview

BizIntel AI is a full-stack retail analytics platform that combines business dashboards, machine learning, deep learning and multi-agent AI to transform transaction data into actionable business insights. It supports customer analytics, risk assessment, historical sales forecasting and natural-language business questions through an integrated web interface.

## Key Features

- **Business dashboard:** visualize revenue, customers, products and sales.
- **CSV ingestion:** validate and store retail transactions in PostgreSQL, with user-specific uploaded datasets.
- **Customer segmentation:** group customers using K-Means and Recency, Frequency and Monetary (RFM) features.
- **Churn prediction:** estimate 60-day customer inactivity risk using Random Forest.
- **Sales forecasting:** explore historical 30-day LSTM sales projections.
- **Anomaly detection:** identify unusual transactions using autoencoder reconstruction error.
- **AI business assistant:** route natural-language queries through LangGraph agents and Gemini-assisted analysis.
- **Authentication:** JWT authentication, HTTP-only cookies, bcrypt password hashing and authentication rate limiting.

## System Architecture

```mermaid
flowchart TD
    U[User] --> F[React and Vite Frontend]
    F --> B[Node.js and Express API]
    B --> DB[(PostgreSQL)]
    B --> A[Python FastAPI Service]
    A --> M[Machine Learning Models]
    A --> D[Deep Learning Models]
    A --> G[LangGraph Agent Workflow]
    G --> M
    G --> D
    G --> L[Google Gemini]
```

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, Recharts, Axios |
| Backend | Node.js, Express.js, REST APIs |
| Database | PostgreSQL |
| AI service | Python, FastAPI, Pydantic |
| Machine learning | scikit-learn, Pandas, NumPy, Joblib |
| Deep learning | PyTorch, LSTM, Autoencoder |
| Agentic AI | LangGraph, Google Gemini |
| Authentication | JWT, bcrypt, HTTP-only cookies |
| Version control | Git, GitHub |

## Machine Learning and Deep Learning

| Model | Business application |
| --- | --- |
| K-Means | Customer segmentation based on RFM behavior |
| Random Forest | Customer churn risk prediction |
| LSTM | Historical sales time-series forecasting |
| Autoencoder | Transaction anomaly detection |

### Recorded Evaluation Results

| Metric | Value |
| --- | ---: |
| Churn accuracy | 66.63% |
| Churn recall | 74.10% |
| Churn F1 score | 0.6980 |
| Churn ROC-AUC | 0.7253 |
| LSTM MAE | 19,692.58 |
| LSTM RMSE | 29,288.85 |
| Weekly baseline MAE | 13,829.86 |
| Transactions scored in anomaly report | 392,692 |
| Transactions flagged as anomalous | 3,665 (0.93%) |

Results are from the saved historical evaluation reports. The LSTM did not outperform the weekly baseline on MAE; improving forecasting is a future objective. Anomaly flags indicate unusual observations, not confirmed fraud.

### Sample Model Outputs

| Churn confusion matrix | Historical sales forecast |
| --- | --- |
| ![Churn confusion matrix](ai-service/outputs/churn_confusion_matrix.png) | ![Sales forecast](ai-service/outputs/sales_forecast.png) |
| **Customer clusters** | **Autoencoder training loss** |
| ![Customer clusters](ai-service/outputs/customer_clusters.png) | ![Autoencoder training loss](ai-service/outputs/autoencoder_training_loss.png) |

## Agentic AI Workflow

LangGraph coordinates specialized agents using shared state and conditional routing.

| Agent | Responsibility |
| --- | --- |
| Supervisor | Determine query intent and route execution |
| Database | Interpret supplied business statistics |
| ML | Access segmentation and churn results |
| DL | Access forecasting and anomaly results |
| Strategy | Formulate business recommendations |
| Verification | Review the generated response |
| Personalized | Analyze uploaded transactions using existing models |
| Personalized Strategy | Formulate dataset-specific recommendations |
| Personalized Verification | Review personalized responses |

The workflow returns the answer, detected intent, verification status, source and agents executed. A verification flag is not a guarantee of factual accuracy.

## Repository Structure

```text
BizIntel-AI/
├── frontend/              # React web application
├── backend/               # Express API and database integration
│   ├── config/
│   ├── middleware/
│   ├── routes/
│   └── server.js
├── ai-service/            # Python AI microservice
│   ├── agents/            # LangGraph workflow
│   ├── ml/                # ML training scripts
│   ├── dl/                # DL training scripts
│   ├── models/            # Saved model artifacts
│   ├── outputs/           # Historical reports and charts
│   ├── main.py
│   ├── model_service.py
│   ├── dataset_analysis.py
│   └── llm_service.py
└── .gitignore
```

## Local Setup (Windows PowerShell)

### 1. Clone the repository

```powershell
git clone https://github.com/adityakumarsingh06/BizIntel-AI.git
cd BizIntel-AI
```

Prerequisites: Git, Node.js, npm, Python, PostgreSQL and a Gemini API key for LLM features.

### 2. Configure PostgreSQL and environment variables

Create a PostgreSQL database and initialize the tables expected by the backend routes (including `users`, `customers`, `products`, `sales` and `retail_transactions`). A complete database initialization script has not been verified in this repository; the schema from the original development environment is required for a fresh installation.

Create `backend/.env`:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_database_password
DB_NAME=bizintel
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
AI_SERVICE_URL=http://127.0.0.1:8000
```

Create `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Create `ai-service/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
```

Never commit actual secrets. Adjust the database name to match your local database.

### 3. Start the AI service

From the project root, in terminal 1:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install fastapi uvicorn pandas numpy scikit-learn joblib torch matplotlib langgraph google-genai python-dotenv
cd ai-service
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

The dependency command is an initial package list; use the original training environment's pinned versions for compatibility with the saved models.

### 4. Start the backend

From the project root, in terminal 2:

```powershell
cd backend
npm ci
node server.js
```

### 5. Start the frontend

From the project root, in terminal 3:

```powershell
cd frontend
npm ci
npm run dev
```

| Service | Local URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Backend health | http://localhost:5000/api/health |
| AI health | http://127.0.0.1:8000/health |
| FastAPI documentation | http://127.0.0.1:8000/docs |

## CSV Dataset Format

The upload route expects these column names:

```csv
InvoiceNo,StockCode,Description,Quantity,InvoiceDate,UnitPrice,CustomerID,Country
```

Use `YYYY-MM-DD HH:MM:SS` for invoice dates. Uploads are limited to 10 MiB and 50,000 data rows. A successful new upload replaces the current user's previous transaction dataset.

## Current Limitations and Roadmap

- Historical reports and the LSTM forecast are based on the demonstration dataset, not a newly uploaded CSV.
- Uploaded-data analysis applies pretrained models; it does not retrain them. Synchronous analysis covers up to 500 customers and 1,000 recent transactions.
- Model retraining requires the original training data and compatible dependencies.
- Planned improvements: reproducible database setup and pinned Python dependencies, improved forecasting, automated testing, and cloud deployment.

## Author

**Aditya Kumar Singh** — B.Tech, Artificial Intelligence and Machine Learning

[GitHub Profile](https://github.com/adityakumarsingh06)

---

Built as an end-to-end AI and software engineering portfolio project, connecting business data, predictive models and agent-based decision support.
