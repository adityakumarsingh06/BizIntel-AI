from llm_service import ask_llm

try:

    response = ask_llm(
        "Explain machine learning in two sentences"
    )

    print("\nGemini Response:")
    print(response)

except Exception as error:

    print("Error type:", type(error).__name__)
    print("Status code:", getattr(error, "code", "Unknown"))