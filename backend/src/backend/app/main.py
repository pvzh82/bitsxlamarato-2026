from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from .auth import router as auth_router
from .db import init_db
from .models import Patient, PatientInput
from .patients_repo import create_patient, get_patient, list_patients, update_patient
from .predict import MODEL_DIR, Predictor
from .predict import router as predict_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fail fast at startup if a bundle is missing or does not match the API's features.
    app.state.predictor = Predictor.load(MODEL_DIR)
    init_db()
    yield


app = FastAPI(
    title="ALS Clinical Decision Support API (research prototype)", lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type"],
)

app.include_router(predict_router)
app.include_router(auth_router)


@app.get("/health")
def health(request: Request):
    return {"status": "ok", **request.app.state.predictor.describe()}


@app.get("/patients")
def list_patients_endpoint() -> list[Patient]:
    return list_patients()


@app.get("/patients/{id}")
def get_patient_endpoint(id: str) -> Patient:
    patient = get_patient(id)
    if patient is None:
        raise HTTPException(status_code=404)
    return patient


@app.post("/patients")
def create_patient_endpoint(input: PatientInput) -> Patient:
    return create_patient(input)


@app.put("/patients/{id}")
def update_patient_endpoint(id: str, input: PatientInput) -> Patient:
    patient = update_patient(id, input)
    if patient is None:
        raise HTTPException(status_code=404)
    return patient
