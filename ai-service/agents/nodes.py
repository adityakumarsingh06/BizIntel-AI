import model_service as service
from llm_service import ask_llm


def visit(state, name):

    return state.get(
        "visited_agents", []
    ) + [name]


# 1. Supervisor Agent

def keyword_supervisor(state):

    question = state["question"].lower()

    if any(word in question for word in [
        "complete report",
        "business analysis",
        "full report",
        "strategy",
        "improve",
        "recommend"
    ]):

        intent = "complete"

    elif any(word in question for word in [
        "churn", "inactive", "retention"
    ]):

        intent = "churn"

    elif any(word in question for word in [
        "segment", "cluster", "loyal"
    ]):

        intent = "segmentation"

    elif any(word in question for word in [
        "forecast", "future",
        "predict sales", "next 30 days"
    ]):

        intent = "forecast"

    elif any(word in question for word in [
        "anomaly", "anomalies",
        "unusual", "fraud", "suspicious"
    ]):

        intent = "anomaly"

    elif any(word in question for word in [
        "revenue", "sales", "orders",
        "products", "customers", "business"
    ]):

        intent = "database"

    else:

        intent = "help"

    return {
        "intent": intent,
        "visited_agents": visit(
            state, "Supervisor Agent"
        )
    }


# 2. Database Agent

def database_agent(state):

    evidence = state.get("evidence", {}).copy()

    evidence["business"] = state.get(
        "business_data", {}
    )

    return {
        "evidence": evidence,
        "visited_agents": visit(
            state, "Database Agent"
        )
    }


# 3. Machine Learning Agent

def ml_agent(state):

    evidence = state.get("evidence", {}).copy()

    intent = state["intent"]

    if intent in ["segmentation", "complete"]:

        evidence["segmentation"] = service.read_csv(
            "segment_summary.csv"
        )

    if intent in ["churn", "complete"]:

        customers = service.read_csv(
            "churn_predictions.csv"
        )

        high_risk = [
            customer for customer in customers
            if customer["RiskLevel"] == "High Risk"
        ]

        evidence["churn"] = {
            "total_customers": len(customers),
            "high_risk_customers": len(high_risk),
            "top_high_risk": high_risk[:5]
        }

    return {
        "evidence": evidence,
        "visited_agents": visit(
            state, "ML Agent"
        )
    }


# 4. Deep Learning Agent

def dl_agent(state):

    evidence = state.get("evidence", {}).copy()

    intent = state["intent"]

    if intent in ["forecast", "complete"]:

        evidence["forecast"] = (
            service.get_sales_forecast()
        )

    if intent in ["anomaly", "complete"]:

        evidence["anomalies"] = {
            "metrics": service.read_json(
                "autoencoder_metrics.json"
            ),
            "transactions": service.read_csv(
                "detected_anomalies.csv", 5
            )
        }

    return {
        "evidence": evidence,
        "visited_agents": visit(
            state, "DL Agent"
        )
    }


# 5. Strategy Agent

def template_strategy(state):

    evidence = state.get("evidence", {})

    sections = []
    recommendations = []

    if "business" in evidence:

        data = evidence["business"]

        if data:

            revenue = float(
                data.get("total_revenue", 0)
            )

            sections.append(
                f"Uploaded dataset revenue: "
                f"GBP {revenue:,.2f}"
            )

            sections.append(
                f"Total customers: "
                f"{data.get('total_customers', 0)}"
            )

            recommendations.append(
                "Review product performance "
                "and optimize inventory."
            )

        else:

            sections.append(
                "No uploaded business data available."
            )

    if "segmentation" in evidence:

        sections.append(
            "\nCustomer Segmentation:"
        )

        for segment in evidence["segmentation"]:

            sections.append(
                f"{segment['Segment']}: "
                f"{segment['Customers']} customers"
            )

        recommendations.append(
            "Create targeted offers for "
            "different customer segments."
        )

    if "churn" in evidence:

        churn = evidence["churn"]

        sections.append(
            f"\nHigh-risk customers: "
            f"{churn['high_risk_customers']} "
            f"out of {churn['total_customers']}"
        )

        for customer in churn["top_high_risk"]:

            probability = (
                customer["ChurnProbability"] * 100
            )

            sections.append(
                f"Customer {customer['CustomerID']}: "
                f"{probability:.2f}% model risk score"
            )

        recommendations.append(
            "Launch targeted customer "
            "retention campaigns."
        )

    if "forecast" in evidence:

        forecast = evidence["forecast"]

        sections.append(
            f"\nHistorical "
            f"{forecast['forecast_days']}-day "
            f"sales forecast: GBP "
            f"{forecast['total_predicted_sales']:,.2f}"
        )

        recommendations.append(
            "Use forecast results as one "
            "input for inventory planning."
        )

    if "anomalies" in evidence:

        metrics = evidence["anomalies"]["metrics"]

        sections.append(
            f"\nUnusual transactions detected: "
            f"{metrics['total_anomalies']}"
        )

        recommendations.append(
            "Manually review unusual transactions. "
            "Anomalies are not confirmed fraud."
        )

    if not sections:

        sections.append(
            "Ask me about revenue, customer "
            "segmentation, churn, sales "
            "forecasting or anomaly detection."
        )

    answer = "\n".join(sections)

    if recommendations:

        answer += "\n\nRecommendations:\n"

        answer += "\n".join(
            f"- {item}"
            for item in recommendations
        )

    if any(key in evidence for key in [
        "segmentation",
        "churn",
        "forecast",
        "anomalies"
    ]):

        answer += (
            "\n\nNote: AI model reports use the "
            "historical demo dataset, not "
            "your privately uploaded CSV."
        )

    return {
        "answer": answer,
        "recommendations": recommendations,
        "visited_agents": visit(
            state, "Strategy Agent"
        )
    }


# 6. Verification Agent

def verification_agent(state):

    evidence = state.get("evidence", {})

    answer = state.get("answer", "").strip()

    required = {
        "database": ["business"],
        "segmentation": ["segmentation"],
        "churn": ["churn"],
        "forecast": ["forecast"],
        "anomaly": ["anomalies"],
        "complete": [
            "business",
            "segmentation",
            "churn",
            "forecast",
            "anomalies"
        ],
        "help": []
    }

    expected = required.get(
        state["intent"], []
    )

    verified = bool(answer) and all(
        bool(evidence.get(key))
        for key in expected
    )

    if not verified:

        answer += (
            "\n\nVerification note: "
            "Some required data is unavailable."
        )

    return {
        "answer": answer,
        "verified": verified,
        "visited_agents": visit(
            state, "Verification Agent"
        )
    }
def supervisor_agent(state):

    question = state["question"]

    allowed_intents = [
        "database",
        "segmentation",
        "churn",
        "forecast",
        "anomaly",
        "complete",
        "help"
    ]

    prompt = f"""
    You are the Supervisor Agent of BizIntel AI.

    Understand the user's question and classify
    it into exactly one of these categories:

    database: Revenue, sales, orders, products,
    and business statistics.

    segmentation: Customer groups and clusters.

    churn: Customer retention and churn risk.

    forecast: Future sales prediction.

    anomaly: Unusual or suspicious transactions.

    complete: Business strategy and full reports.

    help: Unrelated or unsupported questions.

    Understand English, Hindi and Hinglish.

    Return only the category name.
    Do not include any explanation.

    User question:
    {question}
    """

    try:

        intent = ask_llm(prompt).strip().lower()

        if intent not in allowed_intents:
            return keyword_supervisor(state)

        print("LLM selected intent:", intent)

        return {
            "intent": intent,

            "visited_agents": visit(
                state, "Supervisor Agent"
            )
        }

    except Exception as error:

        print(
            "LLM routing fallback:",
            type(error).__name__
        )

        return keyword_supervisor(state)
def strategy_agent(state):

    result = template_strategy(state)

    intent = state.get("intent")

    # Keep private business data local
    if intent in ["database", "complete", "help"]:
        return result

    original_answer = result["answer"]

    prompt = f"""
    You are BizIntel AI, a professional
    business intelligence analyst.

    Explain the following business analysis
    in a simple and professional manner.

    Rules:

    1. Do not invent facts or numbers.
    2. Preserve important numerical values.
    3. Provide practical recommendations.
    4. Explain results in beginner-friendly language.
    5. Anomalies are not confirmed fraud.
    6. These are historical demo dataset results.
    7. Historical forecasts are not current forecasts.

    Business analysis:

    {original_answer}
    """

    try:

        explanation = ask_llm(prompt)

        if explanation.strip():

            result["answer"] = (
                original_answer
                + "\n\nAI Explanation:\n"
                + explanation
            )

            print("LLM strategy successful")

    except Exception as error:

        print(
            "LLM strategy fallback:",
            type(error).__name__
        )

    return result
def personalized_strategy(state):

    results = state.get(
        "dataset_results", {}
    )

    intent = state["intent"]

    summary = results.get("summary", {})

    sections = [
        "Analysis of your uploaded dataset",
        ""
    ]

    if intent == "complete":

        sections.append(
            "Business Overview:"
        )

        sections.append(
            f"Total Revenue: GBP "
            f"{summary['total_revenue']:,.2f}"
        )

        sections.append(
            f"Total Customers: "
            f"{summary['total_customers']}"
        )

        sections.append(
            f"Total Transactions: "
            f"{summary['total_transactions']}"
        )

    if intent in ["segmentation", "complete"]:

        sections.append(
            "\nCustomer Segmentation:"
        )

        for segment in results["segments"]:

            sections.append(
                f"- {segment['name']}: "
                f"{segment['value']} customers"
            )

    if intent in ["churn", "complete"]:

        sections.append(
            "\nCustomer Churn Analysis:"
        )

        sections.append(
            f"Analyzed Customers: "
            f"{summary['analyzed_customers']}"
        )

        sections.append(
            f"High Risk Customers: "
            f"{summary['high_risk_customers']}"
        )

        high_risk = [

            customer

            for customer in results["customers"]

            if customer["risk_level"].lower()
            == "high risk"

        ]

        for customer in high_risk[:5]:

            probability = (
                customer["churn_probability"] * 100
            )

            sections.append(

                f"- Customer "
                f"{customer['customer_id']}: "
                f"{probability:.2f}% risk score"

            )

    if intent in ["anomaly", "complete"]:

        sections.append(
            "\nAnomaly Detection:"
        )

        sections.append(
            f"Analyzed Transactions: "
            f"{summary['analyzed_transactions']}"
        )

        sections.append(
            f"Detected Anomalies: "
            f"{summary['detected_anomalies']}"
        )

        sections.append(
            f"Sample Anomaly Rate: "
            f"{summary['anomaly_rate']}%"
        )

        for transaction in results["anomalies"][:5]:

            sections.append(

                f"- Invoice "
                f"{transaction['invoice_no']}: "
                f"GBP "
                f"{transaction['total_amount']:,.2f}"

            )

    recommendations = []

    if intent in ["segmentation", "complete"]:

        recommendations.append(
            "Review customer segments and "
            "create targeted marketing campaigns."
        )

    if intent in ["churn", "complete"]:

        recommendations.append(
            "Consider retention offers for "
            "customers with high model risk scores."
        )

    if intent in ["anomaly", "complete"]:

        recommendations.append(
            "Manually investigate flagged "
            "transactions before taking action."
        )

    sections.append("\nRecommendations:")

    for recommendation in recommendations:

        sections.append(
            f"- {recommendation}"
        )

    sections.append(
        "\nReference date: "
        + results["reference_date"]
    )

    sections.append(

        "\nAnalysis covers up to 500 "
        "highest-spending customers and "
        "1000 latest transactions. "

        "Models were trained on historical "
        "retail data. Risk scores are not "
        "guaranteed probabilities. "

        "Anomalies are not confirmed fraud."

    )

    return {

        "answer": "\n".join(sections),

        "recommendations": recommendations,

        "visited_agents": visit(
            state, "Strategy Agent"
        )

    }
def personalized_verification(state):

    results = state.get(
        "dataset_results", {}
    )

    summary = results.get(
        "summary", {}
    )

    intent = state["intent"]

    verified = bool(
        state.get("answer")
        and summary
    )

    if intent in ["segmentation", "churn", "complete"]:

        verified = verified and (
            summary.get("analyzed_customers", 0) > 0
        )

    if intent in ["anomaly", "complete"]:

        verified = verified and (
            summary.get("analyzed_transactions", 0) > 0
        )

    return {

        "verified": verified,

        "visited_agents": visit(
            state,
            "Verification Agent"
        )

    }