import uuid

from .db import get_connection
from .models import AlsfrsScores, Patient, PatientInput


def _row_to_patient(row: tuple) -> Patient:
    (
        id_,
        name,
        age,
        sex_male,
        site_of_onset,
        months_since_onset,
        q1_speech,
        q2_salivation,
        q3_swallowing,
        r1_dyspnea,
        r2_orthopnea,
        base_weight_kg,
        fvc_percent,
        svc_percent,
        riluzole_use,
        created_at,
    ) = row
    return Patient(
        id=str(id_),
        name=name,
        age=age,
        sexMale=sex_male,
        siteOfOnset=site_of_onset,
        monthsSinceOnset=months_since_onset,
        alsfrs=AlsfrsScores(
            q1Speech=q1_speech,
            q2Salivation=q2_salivation,
            q3Swallowing=q3_swallowing,
            r1Dyspnea=r1_dyspnea,
            r2Orthopnea=r2_orthopnea,
        ),
        baseWeightKg=base_weight_kg,
        fvcPercent=fvc_percent,
        svcPercent=svc_percent,
        riluzoleUse=riluzole_use,
        createdAt=created_at.isoformat(),
    )


COLUMNS = """id, name, age, sex_male, site_of_onset, months_since_onset,
             q1_speech, q2_salivation, q3_swallowing, r1_dyspnea, r2_orthopnea,
             base_weight_kg, fvc_percent, svc_percent, riluzole_use, created_at"""


def list_patients(doctor_id: str) -> list[Patient]:
    with get_connection() as conn:
        rows = conn.execute(
            f"SELECT {COLUMNS} FROM patients WHERE doctor_id = %s", (doctor_id,)
        ).fetchall()
        return [_row_to_patient(row) for row in rows]


def _is_valid_uuid(id: str) -> bool:
    try:
        uuid.UUID(id)
        return True
    except ValueError:
        return False


def get_patient(doctor_id: str, id: str) -> Patient | None:
    if not _is_valid_uuid(id):
        return None
    with get_connection() as conn:
        row = conn.execute(
            f"SELECT {COLUMNS} FROM patients WHERE id = %s AND doctor_id = %s",
            (id, doctor_id),
        ).fetchone()
        return _row_to_patient(row) if row else None


def create_patient(doctor_id: str, input: PatientInput) -> Patient:
    new_id = str(uuid.uuid4())
    with get_connection() as conn:
        conn.execute(
            """
            INSERT INTO patients
                (id, doctor_id, name, age, sex_male, site_of_onset, months_since_onset,
                 q1_speech, q2_salivation, q3_swallowing, r1_dyspnea, r2_orthopnea,
                 base_weight_kg, fvc_percent, svc_percent, riluzole_use)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                new_id,
                doctor_id,
                input.name,
                input.age,
                input.sexMale,
                input.siteOfOnset,
                input.monthsSinceOnset,
                input.alsfrs.q1Speech,
                input.alsfrs.q2Salivation,
                input.alsfrs.q3Swallowing,
                input.alsfrs.r1Dyspnea,
                input.alsfrs.r2Orthopnea,
                input.baseWeightKg,
                input.fvcPercent,
                input.svcPercent,
                input.riluzoleUse,
            ),
        )
    patient = get_patient(doctor_id, new_id)
    assert patient is not None
    return patient


def update_patient(doctor_id: str, id: str, input: PatientInput) -> Patient | None:
    if not _is_valid_uuid(id):
        return None
    with get_connection() as conn:
        result = conn.execute(
            """
            UPDATE patients SET
                name = %s, age = %s, sex_male = %s, site_of_onset = %s,
                months_since_onset = %s, q1_speech = %s, q2_salivation = %s,
                q3_swallowing = %s, r1_dyspnea = %s, r2_orthopnea = %s,
                base_weight_kg = %s, fvc_percent = %s, svc_percent = %s,
                riluzole_use = %s
            WHERE id = %s AND doctor_id = %s
            """,
            (
                input.name,
                input.age,
                input.sexMale,
                input.siteOfOnset,
                input.monthsSinceOnset,
                input.alsfrs.q1Speech,
                input.alsfrs.q2Salivation,
                input.alsfrs.q3Swallowing,
                input.alsfrs.r1Dyspnea,
                input.alsfrs.r2Orthopnea,
                input.baseWeightKg,
                input.fvcPercent,
                input.svcPercent,
                input.riluzoleUse,
                id,
                doctor_id,
            ),
        )
        if result.rowcount == 0:
            return None
    return get_patient(doctor_id, id)


def delete_patient(doctor_id: str, id: str) -> bool:
    if not _is_valid_uuid(id):
        return False
    with get_connection() as conn:
        result = conn.execute(
            "DELETE FROM patients WHERE id = %s AND doctor_id = %s",
            (id, doctor_id),
        )
        return result.rowcount > 0
