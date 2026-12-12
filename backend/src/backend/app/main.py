from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from .predict import MODEL_DIR, Predictor
from .predict import router as predict_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fail fast at startup if a bundle is missing or does not match the API's features.
    app.state.predictor = Predictor.load(MODEL_DIR)
    yield


app = FastAPI(
    title="ALS Clinical Decision Support API (research prototype)", lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type"],
)

app.include_router(predict_router)


@app.get("/health")
def health(request: Request):
    return {"status": "ok", **request.app.state.predictor.describe()}
