import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import PatientDashboard from "../components/PatientDashboard";
import { getPatient } from "../api/patients";
import type { Patient } from "../types/patient";

export default function PatientDetailView() {
  const { id } = useParams<{ id: string }>();
  const [patient, setPatient] = useState<Patient | null | undefined>(null);

  useEffect(() => {
    if (!id) return;
    getPatient(id).then((p) => setPatient(p ?? undefined));
  }, [id]);

  if (patient === null) return <p>Loading...</p>;
  if (patient === undefined) return <p>Patient not found</p>;

  return <PatientDashboard patient={patient} onSaved={setPatient} />;
}
