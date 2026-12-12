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

  if (patient === null) {
    return (
      <p className="rounded-xl border border-white/10 bg-[#121c29] p-5 text-sm text-slate-300">
        Loading patient record...
      </p>
    );
  }
  if (patient === undefined) {
    return (
      <p className="rounded-xl border border-white/10 bg-[#121c29] p-5 text-sm text-slate-300">
        Patient not found.
      </p>
    );
  }

  return <PatientDashboard patient={patient} onSaved={setPatient} />;
}
