# from typing import TypedDict, Any


# class AgentState(TypedDict, total=False):

#     question: str

#     intent: str

#     business_data: dict[str, Any]

#     evidence: dict[str, Any]

#     recommendations: list[str]

#     answer: str

#     verified: bool

from typing import TypedDict, Any


class AgentState(TypedDict, total=False):

    question: str

    intent: str

    business_data: dict[str, Any]

    transactions: list[dict[str, Any]]

    dataset_results: dict[str, Any]

    evidence: dict[str, Any]

    recommendations: list[str]

    answer: str

    verified: bool

    visited_agents: list[str]