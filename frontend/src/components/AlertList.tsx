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
    return <p>No alerts right now.</p>;
  }
  return (
    <ul className="flex flex-col gap-2">
      {alerts.map(({ patient, monthsToEvent }) => (
        <li key={patient.id}>
          <Link
            to={`/patients/${patient.id}`}
            className="flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800"
          >
            <span className="font-medium">{patient.name}</span>
            <span className="text-sm text-neutral-500">
              {monthsToEvent} months
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
