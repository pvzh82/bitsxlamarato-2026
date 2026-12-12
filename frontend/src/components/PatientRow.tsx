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
      className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#172331] px-4 py-3 transition hover:border-emerald-400/30 hover:bg-[#1a2938]"
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 font-semibold text-emerald-300">
          {patient.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-slate-100">
            {patient.name}
          </span>
          <span className="mt-1 block text-xs text-slate-400">
            {patient.siteOfOnset} onset
          </span>
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
        {eligible === false && (
          <span className="rounded-full border border-amber-400/20 bg-amber-400/10 px-2.5 py-1 font-medium text-amber-300">
            Prediction unavailable
          </span>
        )}
        <span>Added {date}</span>
        <span
          aria-hidden="true"
          className="text-slate-500 transition group-hover:text-emerald-300"
        >
          →
        </span>
      </span>
    </Link>
  );
}
