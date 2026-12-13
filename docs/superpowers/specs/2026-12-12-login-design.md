# Multi-doctor login — Design

## Intent

Each doctor has their own account and sees only their own patients.
`/home` shows the real authenticated doctor's name, not hardcoded "Bob".

## Goals

- Signup (name, email, password) and login per doctor.
- Session via `httpOnly` cookie (no JWT in `localStorage`).
- `patients` gains an owner (`doctor_id`) — each doctor only sees/edits/creates their own.
- `/home` shows the name of the doctor in the active session.
- Patient routes protected on the frontend (no session → `/login`).

## Non-goals

- Password recovery, email verification, 2FA.
- Roles other than "doctor" (admin, etc.).
- Sharing a patient between doctors.

## Approaches considered

| Decision | Chosen | Dropped | Why |
|---|---|---|---|
| Session mechanism | `httpOnly` signed cookie (hmac + `doctor_id` + expiry) | JWT in `localStorage` (readable by JS, XSS risk) / full auth library (too much for "simple version") | Same effort as JWT, safer by default, zero new heavy dependency |
| Doctor signup | Self-signup | Created by us manually | "Simple version" implies a normal signup flow, not manual seeding |
| Password hashing | `bcrypt` (new dependency, required) | Plain text | Non-negotiable, never store plain passwords |

## Decided (how)

**Backend — new table:**
```sql
CREATE TABLE doctors (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
```
`patients` gains `doctor_id UUID NOT NULL REFERENCES doctors(id)`.

**Backend — new endpoints** (`backend/src/backend/app/auth.py`):
- `POST /auth/signup` (name, email, password) → creates doctor, sets cookie, returns `{id, name}`.
- `POST /auth/login` (email, password) → verifies, sets cookie.
- `POST /auth/logout` → clears cookie.
- `GET /auth/me` → `{id, name}` for the session's doctor, or 401.

**Backend — protection**: all existing `/patients*` routes go through a
FastAPI dependency (`Depends(current_doctor_id)`) that reads the
cookie, verifies signature+expiry, returns 401 if invalid.
`list_patients`/`create_patient`/`get_patient`/`update_patient` filter
by `doctor_id` (a doctor can never see/edit another doctor's patients —
`get`/`update` return 404, not 403, so as not to reveal the id exists).

**Frontend**: `AuthContext` (React context) with `{doctor, login, signup, logout}`.
A `RequireAuth` component wrapping `/home` and `/patients*` — without a
session, `<Navigate to="/login" />`. New pages `LoginView`, `SignupView`.
`fetch` with `credentials: 'include'` on every call (needed for CORS
with cookies). `HomeView` uses `doctor.name` from the context instead
of `"Bob"`.

## Left to the builder

- Exact visual design of login/signup (reuse `glass-panel`, existing palette).
- Exact error message when login fails (wrong email/password — never
  say which of the two is wrong, for security).
