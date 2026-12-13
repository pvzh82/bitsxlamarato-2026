import os
from contextlib import asynccontextmanager

from fastapi import Cookie, Depends, FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

from .auth import router as auth_router
from .auth import verify_session_cookie, COOKIE_NAME
from .db import init_db
from .models import Patient, PatientInput
from .patients_repo import (
    create_patient,
    delete_patient,
    get_patient,
    list_patients,
    update_patient,
)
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

origins = ["http://localhost:5173"]
if frontend_url := os.environ.get("FRONTEND_URL"):
    origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE"],
    allow_headers=["Content-Type"],
)

app.include_router(predict_router)
app.include_router(auth_router)


def current_doctor_id(session: str | None = Cookie(None, alias=COOKIE_NAME)) -> str:
    doctor_id = verify_session_cookie(session)
    if doctor_id is None:
        raise HTTPException(status_code=401)
    return doctor_id


@app.get("/health")
def health(request: Request):
    return {"status": "ok", **request.app.state.predictor.describe()}


@app.get("/patients")
def list_patients_endpoint(doctor_id: str = Depends(current_doctor_id)) -> list[Patient]:
    return list_patients(doctor_id)


@app.get("/patients/{id}")
def get_patient_endpoint(id: str, doctor_id: str = Depends(current_doctor_id)) -> Patient:
    patient = get_patient(doctor_id, id)
    if patient is None:
        raise HTTPException(status_code=404)
    return patient


@app.post("/patients")
def create_patient_endpoint(
    input: PatientInput, doctor_id: str = Depends(current_doctor_id)
) -> Patient:
    return create_patient(doctor_id, input)


@app.put("/patients/{id}")
def update_patient_endpoint(
    id: str, input: PatientInput, doctor_id: str = Depends(current_doctor_id)
) -> Patient:
    patient = update_patient(doctor_id, id, input)
    if patient is None:
        raise HTTPException(status_code=404)
    return patient


@app.delete("/patients/{id}", status_code=204)
def delete_patient_endpoint(id: str, doctor_id: str = Depends(current_doctor_id)) -> None:
    if not delete_patient(doctor_id, id):
        raise HTTPException(status_code=404)
