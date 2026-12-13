import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import PatientRow, { LIST_GRID_COLS, type PatientStatus } from "../components/PatientRow";
import SearchIcon from "../components/icons/SearchIcon";
import { listPatients } from "../api/patients";
import { getPrediction } from "../api/prediction";
import { monthsToNearestEvent } from "../lib/alerts";
import { useLanguage } from "../context/LanguageContext";
import type { Patient } from "../types/patient";

const ATTENTION_HORIZON_MONTHS = 12;

type StatusFilter = "all" | PatientStatus;

export default function PatientListView() {
  const { t } = useLanguage();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [status, setStatus] = useState<Record<string, PatientStatus>>({});
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  useEffect(() => {
    listPatients().then((list) => {
      setPatients(list);
      Promise.allSettled(
        list.map(async (p) => ({ id: p.id, prediction: await getPrediction(p) })),
      ).then((results) => {
        const map: Record<string, PatientStatus> = {};
        for (const r of results) {
          if (r.status !== "fulfilled") continue;
          const { id, prediction } = r.value;
          if (!prediction.eligible) {
            map[id] = "unavailable";
            continue;
          }
          const monthsToEvent = monthsToNearestEvent(prediction);
          map[id] =
            monthsToEvent !== null && monthsToEvent <= ATTENTION_HORIZON_MONTHS
              ? "attention"
              : "monitoring";
        }
        setStatus(map);
      });
    });
  }, []);

  const visiblePatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (query && !p.name.toLowerCase().includes(query)) return false;
      const patientStatus = status[p.id] ?? "pending";
      if (statusFilter !== "all" && patientStatus !== statusFilter) return false;
      return true;
    });
  }, [patients, status, search, statusFilter]);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
            {t("patientManagement")}
          </span>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[var(--color-text)]">
            {t("patients")}
          </h1>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            {t("patientListIntro")}
          </p>
        </div>
        <Link
          to="/patients/new"
          className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-600"
        >
          {t("newPatientShort")}
        </Link>
      </header>

      {patients.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-6 py-12 text-center">
          <h2 className="font-display text-lg font-semibold text-[var(--color-text)]">
            {t("noPatientsYet")}
          </h2>
          <p className="mt-2 text-sm text-[var(--color-text-muted)]">
            {t("noPatientsBody")}
          </p>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl shadow-black/10">
          <div className="flex flex-col gap-3 border-b border-[var(--color-border)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-64">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--color-text-subtle)]">
                <SearchIcon size={15} />
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchByName")}
                className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-sunken)] py-2 pl-9 pr-3 text-sm text-[var(--color-text-base)] outline-none placeholder:text-[var(--color-text-subtle)] focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-4 py-2 text-sm text-[var(--color-text-base)] outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20"
            >
              <option value="all">{t("allStatuses")}</option>
              <option value="attention">{t("needsAttention")}</option>
              <option value="monitoring">{t("monitoring")}</option>
              <option value="unavailable">{t("predictionUnavailable")}</option>
            </select>
          </div>
          <div
            className={`hidden ${LIST_GRID_COLS} gap-4 px-7 pt-4 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--color-text-subtle)] sm:grid`}
          >
            <span>{t("colPatient")}</span>
            <span>{t("colAge")}</span>
            <span>{t("colStatus")}</span>
            <span>{t("colAdded")}</span>
            <span />
          </div>
          <div className="flex flex-col gap-2 p-3 sm:p-4">
            {visiblePatients.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-[var(--color-text-muted)]">
                {t("noMatchSearch")}
              </p>
            ) : (
              visiblePatients.map((p) => (
                <PatientRow
                  key={p.id}
                  patient={p}
                  status={status[p.id] ?? "pending"}
                />
              ))
            )}
          </div>
        </section>
      )}
    </div>
  );
}
