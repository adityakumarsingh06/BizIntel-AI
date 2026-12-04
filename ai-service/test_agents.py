from agents.workflow import run_agent

while True:

    question = input("\nAsk BizIntel AI: ")

    if question.lower() == "exit":
        break

    try:

        result = run_agent(question)

        print("\nAI Response:")
        print(result["answer"])

        print("\nAgents Used:")
        print(result["agents_used"])

        print("\nVerified:")
        print(result["verified"])

    except Exception as error:

        print("Error:", error)