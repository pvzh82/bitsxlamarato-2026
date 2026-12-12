from typing import Literal, Optional

from pydantic import BaseModel


class AlsfrsScores(BaseModel):
    q1Speech: int
    q2Salivation: int
    q3Swallowing: int
    r1Dyspnea: Optional[int] = None
    r2Orthopnea: Optional[int] = None


class PatientInput(BaseModel):
    name: str
    age: int
    sexMale: bool
    siteOfOnset: Literal["bulbar", "limb", "bulbar_and_limb"]
    monthsSinceOnset: float
    alsfrs: AlsfrsScores
    baseWeightKg: Optional[float] = None
    fvcPercent: Optional[float] = None
    svcPercent: Optional[float] = None
    riluzoleUse: bool


class Patient(PatientInput):
    id: str
    createdAt: str


class DoctorSignup(BaseModel):
    name: str
    email: str
    password: str


class DoctorLogin(BaseModel):
    email: str
    password: str


class Doctor(BaseModel):
    id: str
    name: str
