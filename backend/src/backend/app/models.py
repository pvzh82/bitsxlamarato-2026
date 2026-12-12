from typing import Literal

from pydantic import BaseModel


class AlsfrsScores(BaseModel):
    q1Speech: int
    q2Salivation: int
    q3Swallowing: int
    r1Dyspnea: int
    r2Orthopnea: int


class PatientInput(BaseModel):
    name: str
    age: int
    sexMale: bool
    siteOfOnset: Literal["bulbar", "limb", "bulbar_and_limb"]
    monthsSinceOnset: float
    alsfrs: AlsfrsScores
    baseWeightKg: float
    fvcPercent: float
    svcPercent: float
    riluzoleUse: bool


class Patient(PatientInput):
    id: str
    createdAt: str
