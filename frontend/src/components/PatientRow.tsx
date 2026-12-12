import { Link } from "react-router-dom";
import type { Patient } from "../types/patient";

interface PatientRowProps {
  patient: Patient;
  eligible?: boolean;
}

export default function PatientRow({ patient, eligible }: PatientRowProps) {
  const date = new Date(patient.createdAt).toLocaleDateString();
  return (
    <Link
      to={`/patients/${patient.id}`}
      className="glass-panel flex items-center justify-between rounded-xl px-4 py-3 transition hover:bg-white/10"
    >
      <span className="font-medium">{patient.name}</span>
      <span className="flex items-center gap-2 text-sm text-neutral-500">
        {eligible === false && (
          <span className="rounded-full bg-amber-900/40 px-2 py-0.5 text-xs text-amber-300">
            Not applicable
          </span>
        )}
        {patient.siteOfOnset} · {date}
      </span>
    </Link>
  );
}
