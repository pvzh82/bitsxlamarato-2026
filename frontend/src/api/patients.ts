import type { Patient, PatientInput } from "../types/patient";

let patients: Patient[] = [];

export async function listPatients(): Promise<Patient[]> {
  return patients;
}

export async function getPatient(id: string): Promise<Patient | undefined> {
  return patients.find((p) => p.id === id);
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  const patient: Patient = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };
  patients = [...patients, patient];
  return patient;
}

export async function updatePatient(
  id: string,
  input: PatientInput,
): Promise<Patient> {
  const index = patients.findIndex((p) => p.id === id);
  if (index === -1) throw new Error(`Patient ${id} not found`);
  const updated: Patient = { ...patients[index], ...input };
  patients = [
    ...patients.slice(0, index),
    updated,
    ...patients.slice(index + 1),
  ];
  return updated;
}
