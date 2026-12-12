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
      className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800"
    >
      <span className="font-medium">{patient.name}</span>
      <span className="text-sm text-neutral-500">
        {patient.siteOfOnset} · {date}
      </span>
    </Link>
  );
}
