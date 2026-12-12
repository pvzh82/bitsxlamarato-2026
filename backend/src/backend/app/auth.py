import hashlib
import hmac
import os
import time
import uuid

import bcrypt
import psycopg
from fastapi import APIRouter, Cookie, HTTPException, Response
from fastapi.responses import JSONResponse

from .db import get_connection
from .models import Doctor, DoctorLogin, DoctorSignup

SECRET = os.environ["SESSION_SECRET"].encode()
COOKIE_NAME = "session"
SESSION_TTL_SECONDS = 60 * 60 * 24 * 7  # 7 days


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()


def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())


def make_session_cookie(doctor_id: str) -> str:
    expiry = str(int(time.time()) + SESSION_TTL_SECONDS)
    payload = f"{doctor_id}:{expiry}"
    sig = hmac.new(SECRET, payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}:{sig}"


def verify_session_cookie(cookie: str | None) -> str | None:
    if not cookie:
        return None
    try:
        doctor_id, expiry, sig = cookie.split(":")
    except ValueError:
        return None
    payload = f"{doctor_id}:{expiry}"
    expected = hmac.new(SECRET, payload.encode(), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    if int(expiry) < time.time():
        return None
    return doctor_id
router = APIRouter(prefix="/auth")


def _set_cookie(response: Response, doctor_id: str) -> None:
    response.set_cookie(
        COOKIE_NAME,
        make_session_cookie(doctor_id),
        httponly=True,
        samesite="lax",
        max_age=SESSION_TTL_SECONDS,
    )


@router.post("/signup")
def signup(body: DoctorSignup, response: Response) -> Doctor:
    doctor_id = str(uuid.uuid4())
    with get_connection() as conn:
        try:
            conn.execute(
                "INSERT INTO doctors (id, name, email, password_hash) VALUES (%s, %s, %s, %s)",
                (doctor_id, body.name, body.email, hash_password(body.password)),
            )
        except psycopg.errors.UniqueViolation:
            raise HTTPException(status_code=409, detail="Email already registered")
    _set_cookie(response, doctor_id)
    return Doctor(id=doctor_id, name=body.name)


@router.post("/login")
def login(body: DoctorLogin, response: Response) -> Doctor:
    with get_connection() as conn:
        row = conn.execute(
            "SELECT id, name, password_hash FROM doctors WHERE email = %s",
            (body.email,),
        ).fetchone()
    if row is None or not verify_password(body.password, row[2]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    _set_cookie(response, str(row[0]))
    return Doctor(id=str(row[0]), name=row[1])


@router.post("/logout")
def logout(response: Response) -> dict:
    response.delete_cookie(COOKIE_NAME)
    return {"status": "ok"}


@router.get("/me")
def me(session: str | None = Cookie(None, alias=COOKIE_NAME)) -> Doctor:
    doctor_id = verify_session_cookie(session)
    if doctor_id is None:
        raise HTTPException(status_code=401)
    with get_connection() as conn:
        row = conn.execute(
            "SELECT name FROM doctors WHERE id = %s", (doctor_id,)
        ).fetchone()
    if row is None:
        raise HTTPException(status_code=401)
    return Doctor(id=doctor_id, name=row[0])
