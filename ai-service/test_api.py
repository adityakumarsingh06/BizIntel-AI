from fastapi import FastAPI

app = FastAPI(telemetry={"logs": False})

@app.get("/")
def home():
    return {"message": "FastAPI working"}

@app.get("/health")
def health():
    return {"status": "healthy"}