import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import PatientDashboard from "../components/PatientDashboard";
import { getPatient } from "../api/patients";
import { useLanguage } from "../context/LanguageContext";
import type { Patient } from "../types/patient";

export default function PatientDetailView() {
  const { id } = useParams<{ id: string }>();
  const [patient, setPatient] = useState<Patient | null | undefined>(null);
  const { t } = useLanguage();

  useEffect(() => {
    if (!id) return;
    getPatient(id).then((p) => setPatient(p ?? undefined));
  }, [id]);

  if (patient === null) {
    return (
      <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm text-[var(--color-text-dim)]">
        {t("loadingPatientRecord")}
      </p>
    );
  }
  if (patient === undefined) {
    return (
      <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 text-sm text-[var(--color-text-dim)]">
        {t("patientNotFound")}
      </p>
    );
  }

  return <PatientDashboard patient={patient} onSaved={setPatient} />;
}
