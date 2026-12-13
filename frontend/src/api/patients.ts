import type { Patient, PatientInput } from "../types/patient";

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export async function listPatients(): Promise<Patient[]> {
  const res = await fetch(`${BASE_URL}/patients`, { credentials: "include" });
  return res.json();
}

export async function getPatient(id: string): Promise<Patient | undefined> {
  const res = await fetch(`${BASE_URL}/patients/${id}`, { credentials: "include" });
  if (res.status === 404) return undefined;
  return res.json();
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  const res = await fetch(`${BASE_URL}/patients`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function updatePatient(
  id: string,
  input: PatientInput,
): Promise<Patient> {
  const res = await fetch(`${BASE_URL}/patients/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(input),
  });
  return res.json();
}

export async function deletePatient(id: string): Promise<void> {
  const res = await fetch(`${BASE_URL}/patients/${id}`, {
    method: "DELETE",
    credentials: "include",
  });
  if (!res.ok) throw new Error(`Failed to delete patient (${res.status})`);
}
