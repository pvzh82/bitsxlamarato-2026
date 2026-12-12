import { Link } from "react-router-dom";
import type { Patient } from "../types/patient";

interface Alert {
  patient: Patient;
  monthsToEvent: number;
}

interface AlertListProps {
  alerts: Alert[];
}

export default function AlertList({ alerts }: AlertListProps) {
  if (alerts.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/10 bg-[#172331] px-4 py-8 text-center text-sm text-slate-400">
        No patients meet this view's current prediction window.
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {alerts.map(({ patient, monthsToEvent }) => (
        <li key={patient.id}>
          <Link
            to={`/patients/${patient.id}`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-[#172331] px-4 py-3 transition hover:border-emerald-400/30 hover:bg-[#1a2938]"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-100">
                {patient.name}
              </span>
              <span className="mt-1 block text-xs text-slate-400">
                Estimated time to next event
              </span>
            </span>
            <span className="shrink-0 rounded-lg bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-300">
              {monthsToEvent} mo
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
