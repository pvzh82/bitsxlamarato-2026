import { Link } from "react-router-dom";
import type { Patient } from "../types/patient";

interface PatientRowProps {
  patient: Patient;
}

export default function PatientRow({ patient }: PatientRowProps) {
  const date = new Date(patient.createdAt).toLocaleDateString();
  return (
    <Link
      to={`/patients/${patient.id}`}
      className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 transition hover:bg-white/10"
    >
      <span className="font-medium">{patient.name}</span>
      <span className="text-sm text-neutral-500">
        {patient.siteOfOnset} · {date}
      </span>
    </Link>
  );
}
