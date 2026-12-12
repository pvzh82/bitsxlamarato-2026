import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import PatientRow from "../components/PatientRow";
import { listPatients } from "../api/patients";
import { getPrediction } from "../api/prediction";
import type { Patient } from "../types/patient";

export default function PatientListView() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [eligibility, setEligibility] = useState<Record<string, boolean>>({});

  useEffect(() => {
    listPatients().then((list) => {
      setPatients(list);
      Promise.allSettled(
        list.map(async (p) => ({ id: p.id, prediction: await getPrediction(p) })),
      ).then((results) => {
        const map: Record<string, boolean> = {};
        for (const r of results) {
          if (r.status === "fulfilled") map[r.value.id] = r.value.prediction.eligible;
        }
        setEligibility(map);
      });
    });
  }, []);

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
          <div className="border-b border-white/10 px-5 py-4">
            <h2 className="font-display text-sm font-semibold text-slate-200">
              Patient records
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {patients.length} {patients.length === 1 ? "record" : "records"}
            </p>
          </div>
          <div className="flex flex-col gap-2 p-3 sm:p-4">
            {patients.map((p) => (
              <PatientRow
                key={p.id}
                patient={p}
                eligible={eligibility[p.id]}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
