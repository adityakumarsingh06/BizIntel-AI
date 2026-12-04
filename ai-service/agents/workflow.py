# from langgraph.graph import StateGraph, START, END

# from agents.state import AgentState

# from agents.nodes import (
#     supervisor_agent,
#     database_agent,
#     ml_agent,
#     dl_agent,
#     strategy_agent,
#     verification_agent
# )


# def route_agent(state):

#     intent = state["intent"]

#     if intent in ["database", "complete"]:
#         return "database"

#     if intent in ["churn", "segmentation"]:
#         return "ml"

#     if intent in ["forecast", "anomaly"]:
#         return "dl"

#     return "strategy"


# def after_database(state):

#     if state["intent"] == "complete":
#         return "ml"

#     return "strategy"


# def after_ml(state):

#     if state["intent"] == "complete":
#         return "dl"

#     return "strategy"


# # Create graph

# builder = StateGraph(AgentState)


# # Register agents

# builder.add_node(
#     "supervisor", supervisor_agent
# )

# builder.add_node(
#     "database", database_agent
# )

# builder.add_node(
#     "ml", ml_agent
# )

# builder.add_node(
#     "dl", dl_agent
# )

# builder.add_node(
#     "strategy", strategy_agent
# )

# builder.add_node(
#     "verification", verification_agent
# )


# # Starting point

# builder.add_edge(
#     START, "supervisor"
# )


# # Conditional routing

# builder.add_conditional_edges(
#     "supervisor",
#     route_agent,
#     {
#         "database": "database",
#         "ml": "ml",
#         "dl": "dl",
#         "strategy": "strategy"
#     }
# )


# builder.add_conditional_edges(
#     "database",
#     after_database,
#     {
#         "ml": "ml",
#         "strategy": "strategy"
#     }
# )


# builder.add_conditional_edges(
#     "ml",
#     after_ml,
#     {
#         "dl": "dl",
#         "strategy": "strategy"
#     }
# )


# builder.add_edge(
#     "dl", "strategy"
# )

# builder.add_edge(
#     "strategy", "verification"
# )

# builder.add_edge(
#     "verification", END
# )


# # Compile graph

# agent_graph = builder.compile()


# # Execute agents

# def run_agent(question, business_data=None):

#     result = agent_graph.invoke({
#         "question": question,
#         "business_data": business_data or {},
#         "evidence": {},
#         "visited_agents": []
#     })

#     return {
#         "question": question,
#         "intent": result["intent"],
#         "answer": result["answer"],
#         "verified": result["verified"],
#         "agents_used": result["visited_agents"]
#     }


from langgraph.graph import StateGraph, START, END

from agents.state import AgentState

from agents.personalized import personalized_agent

from agents.nodes import (

    supervisor_agent,

    database_agent,

    ml_agent,

    dl_agent,

    strategy_agent,

    verification_agent,

    personalized_strategy,

    personalized_verification

)


def route_agent(state):

    intent = state["intent"]

    transactions = state.get(
        "transactions", []
    )

    # Use personalized analysis when possible

    if transactions and intent in [

        "segmentation",

        "churn",

        "anomaly",

        "complete"

    ]:

        return "personalized"

    # Existing workflow

    if intent in ["database", "complete"]:

        return "database"

    if intent in ["churn", "segmentation"]:

        return "ml"

    if intent in ["forecast", "anomaly"]:

        return "dl"

    return "strategy"


def after_database(state):

    if state["intent"] == "complete":

        return "ml"

    return "strategy"


def after_ml(state):

    if state["intent"] == "complete":

        return "dl"

    return "strategy"


builder = StateGraph(AgentState)


# Register all agents

builder.add_node(
    "supervisor", supervisor_agent
)

builder.add_node(
    "database", database_agent
)

builder.add_node(
    "ml", ml_agent
)

builder.add_node(
    "dl", dl_agent
)

builder.add_node(
    "strategy", strategy_agent
)

builder.add_node(
    "verification", verification_agent
)

builder.add_node(
    "personalized", personalized_agent
)

builder.add_node(
    "personalized_strategy",
    personalized_strategy
)

builder.add_node(
    "personalized_verification",
    personalized_verification
)


# Entry point

builder.add_edge(
    START, "supervisor"
)


# Conditional routing

builder.add_conditional_edges(

    "supervisor",

    route_agent,

    {

        "database": "database",

        "ml": "ml",

        "dl": "dl",

        "strategy": "strategy",

        "personalized": "personalized"

    }

)


builder.add_conditional_edges(

    "database",

    after_database,

    {

        "ml": "ml",

        "strategy": "strategy"

    }

)


builder.add_conditional_edges(

    "ml",

    after_ml,

    {

        "dl": "dl",

        "strategy": "strategy"

    }

)


# Standard workflow

builder.add_edge(
    "dl", "strategy"
)

builder.add_edge(
    "strategy", "verification"
)

builder.add_edge(
    "verification", END
)


# Personalized workflow

builder.add_edge(

    "personalized",

    "personalized_strategy"

)

builder.add_edge(

    "personalized_strategy",

    "personalized_verification"

)

builder.add_edge(

    "personalized_verification",

    END

)


agent_graph = builder.compile()


def run_agent(

    question,

    business_data=None,

    transactions=None

):

    result = agent_graph.invoke({

        "question": question,

        "business_data": business_data or {},

        "transactions": transactions or [],

        "dataset_results": {},

        "evidence": {},

        "visited_agents": []

    })

    answer = result["answer"]

    if not transactions and result["intent"] in [

        "segmentation",

        "churn",

        "anomaly",

        "complete"

    ]:

        answer = (

            "No uploaded transactions were supplied. "
            "The following ML/DL results are "
            "historical demonstration results.\n\n"

            + answer

        )

    return {

        "question": question,

        "intent": result["intent"],

        "answer": answer,

        "verified": result["verified"],

        "agents_used": result["visited_agents"],

        "source": (

            "Uploaded dataset"

            if result.get("dataset_results")

            else "Uploaded business statistics"

            if result["intent"] == "database"
            and business_data

            else "Historical demo or general help"

        )

    }