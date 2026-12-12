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
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Patients</h1>
        <Link
          to="/patients/new"
          className="rounded-lg bg-emerald-700 px-4 py-2 text-white"
        >
          New patient
        </Link>
      </div>

      {patients.length === 0 ? (
        <p>You haven't added any patients yet.</p>
      ) : (
        patients.map((p) => (
          <PatientRow key={p.id} patient={p} eligible={eligibility[p.id]} />
        ))
      )}
    </div>
  );
}
