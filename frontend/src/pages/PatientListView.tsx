import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import PatientRow, { LIST_GRID_COLS, type PatientStatus } from "../components/PatientRow";
import SearchIcon from "../components/icons/SearchIcon";
import { listPatients } from "../api/patients";
import { getPrediction } from "../api/prediction";
import { monthsToNearestEvent } from "../lib/alerts";
import type { Patient } from "../types/patient";

const ATTENTION_HORIZON_MONTHS = 12;

type StatusFilter = "all" | PatientStatus;

export default function PatientListView() {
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
      <header className="flex flex-col gap-3 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
            Patient management
          </span>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">
            Patients
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Patient records entered by the care team.
          </p>
        </div>
        <Link
          to="/patients/new"
          className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-600"
        >
          + New patient
        </Link>
      </header>

      {patients.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-white/15 bg-[#121c29] px-6 py-12 text-center">
          <h2 className="font-display text-lg font-semibold text-white">
            No patients yet
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            You haven't added any patient records.
          </p>
        </section>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#121c29] shadow-xl shadow-black/10">
          <div className="flex flex-col gap-3 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:w-64">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500">
                <SearchIcon size={15} />
              </span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name"
                className="w-full rounded-lg border border-white/10 bg-[#0f1925] py-2 pl-9 pr-3 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="rounded-full border border-white/10 bg-[#0f1925] px-4 py-2 text-sm text-slate-100 outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20"
            >
              <option value="all">All statuses</option>
              <option value="attention">Needs attention</option>
              <option value="monitoring">Monitoring</option>
              <option value="unavailable">Prediction unavailable</option>
            </select>
          </div>
          <div
            className={`hidden ${LIST_GRID_COLS} gap-4 px-7 pt-4 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-500 sm:grid`}
          >
            <span>Patient</span>
            <span>Age</span>
            <span>Status</span>
            <span>Added</span>
            <span />
          </div>
          <div className="flex flex-col gap-2 p-3 sm:p-4">
            {visiblePatients.length === 0 ? (
              <p className="px-2 py-6 text-center text-sm text-slate-400">
                No patients match this search or filter.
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
