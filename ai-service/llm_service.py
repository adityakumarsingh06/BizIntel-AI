import os

from pathlib import Path
from dotenv import load_dotenv
from google import genai
from google.genai import types


load_dotenv(
    Path(__file__).resolve().parent / ".env"
)


def ask_llm(prompt):

    api_key = os.getenv("GEMINI_API_KEY")

    if not api_key:
        raise ValueError("Gemini API key is missing")

    model = os.getenv(
        "GEMINI_MODEL",
        "gemini-flash-lite-latest"
    )

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(
            api_version="v1beta",
            timeout=12000
        )
    )

    response = client.models.generate_content(
        model=model,
        contents=prompt
    )

    return response.text or ""