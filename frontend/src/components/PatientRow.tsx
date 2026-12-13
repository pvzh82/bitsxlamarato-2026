import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext";
import type { TranslationKey } from "../i18n/translations";
import type { Patient } from "../types/patient";

export type PatientStatus = "attention" | "monitoring" | "unavailable" | "pending";

// Shared with the header row in PatientListView so columns line up exactly —
// fixed widths, not "auto", because each row is its own grid container and
// auto-sized columns drift between rows of different content length.
export const LIST_GRID_COLS = "grid-cols-[minmax(0,1fr)_72px_140px_112px_20px]";

interface PatientRowProps {
  patient: Patient;
  status: PatientStatus;
}

const statusBadge: Record<PatientStatus, string> = {
  attention: "border-amber-400/20 bg-amber-400/10 text-amber-300",
  monitoring: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300",
  unavailable: "border-[var(--color-border)] bg-[var(--color-overlay)] text-[var(--color-text-muted)]",
  pending: "border-[var(--color-border)] bg-[var(--color-overlay)] text-[var(--color-text-subtle)]",
};

const statusLabelKey: Record<PatientStatus, TranslationKey | null> = {
  attention: "needsAttention",
  monitoring: "monitoring",
  unavailable: "predictionUnavailable",
  pending: null,
};

export default function PatientRow({ patient, status }: PatientRowProps) {
  const { t } = useLanguage();
  const date = new Date(patient.createdAt).toLocaleDateString();
  const labelKey = statusLabelKey[status];
  return (
    <Link
      to={`/patients/${patient.id}`}
      className={`group grid ${LIST_GRID_COLS} items-center gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-raised)] px-4 py-3 transition hover:border-emerald-400/30 hover:bg-[var(--color-surface-hover)]`}
    >
      <span className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/10 font-semibold text-emerald-300">
          {patient.name.slice(0, 1).toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-[var(--color-text-base)]">
            {patient.name}
          </span>
          <span className="mt-1 block text-xs text-[var(--color-text-muted)]">
            ID {patient.id.slice(0, 8).toUpperCase()}
          </span>
        </span>
      </span>
      <span className="hidden text-sm text-[var(--color-text-dim)] sm:block">
        {patient.age} {t("years")}
      </span>
      <span
        className={`hidden whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-medium sm:block ${statusBadge[status]}`}
      >
        {labelKey ? t(labelKey) : "…"}
      </span>
      <span className="hidden whitespace-nowrap text-xs text-[var(--color-text-muted)] sm:block">
        {t("addedOn", { date })}
      </span>
      <span
        aria-hidden="true"
        className="text-[var(--color-text-subtle)] transition group-hover:text-emerald-300"
      >
        →
      </span>
    </Link>
  );
}
