import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import type { Patient } from "../types/patient";

interface Alert {
  patient: Patient;
  monthsToEvent: number;
}

interface AlertListProps {
  alerts: Alert[];
}

export default function AlertList({ alerts }: AlertListProps) {
  const { t } = useLanguage();

  if (alerts.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-raised)] px-4 py-8 text-center text-sm text-[var(--color-text-muted)]">
        {t("noAlertsInWindow")}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {alerts.map(({ patient, monthsToEvent }) => (
        <li key={patient.id}>
          <Link
            to={`/patients/${patient.id}`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] px-4 py-3 transition hover:border-emerald-400/30 hover:bg-[var(--color-surface-hover)]"
          >
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-[var(--color-text-base)]">
                {patient.name}
              </span>
              <span className="mt-1 block text-xs text-[var(--color-text-muted)]">
                {t("estimatedTimeToEvent")}
              </span>
            </span>
            <span className="shrink-0 rounded-lg bg-emerald-400/10 px-3 py-2 text-sm font-semibold text-emerald-300">
              {t("monthsAbbrev", { n: monthsToEvent })}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
