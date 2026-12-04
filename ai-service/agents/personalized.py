from dataset_analysis import analyze_dataset


def personalized_agent(state):

    transactions = state.get(
        "transactions", []
    )

    intent = state.get("intent", "help")

    required_intents = [

        "segmentation",

        "churn",

        "anomaly",

        "complete"

    ]

    if intent not in required_intents:

        return {}

    if not transactions:

        return {
            "dataset_results": {}
        }

    # Run AI analysis on uploaded transactions

    results = analyze_dataset(
        transactions
    )

    visited = state.get(
        "visited_agents", []
    )

    return {

        "dataset_results": results,

        "visited_agents": visited + [
            "Personalized Analysis Agent"
        ]

    }