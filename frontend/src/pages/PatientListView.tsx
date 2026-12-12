import { Link } from "react-router-dom";
import PatientRow from "../components/PatientRow";
import type { Patient } from "../types/patient";

const SAMPLE_PATIENTS: Patient[] = [
  {
    id: "sample-1",
    createdAt: new Date().toISOString(),
    name: "Jane Doe",
    age: 55,
    siteOfOnset: "bulbar",
    monthsSinceOnset: 10,
    alsfrs: { q3Swallowing: 2, q10Respiratory: 3 },
    fvcPercent: 65,
    svcPercent: 70,
    riluzoleUse: true,
  },
  {
    id: "sample-2",
    createdAt: new Date().toISOString(),
    name: "John Smith",
    age: 48,
    siteOfOnset: "limb",
    monthsSinceOnset: 4,
    alsfrs: { q3Swallowing: 4, q10Respiratory: 4 },
    fvcPercent: 95,
    svcPercent: 95,
    riluzoleUse: false,
  },
];

export default function PatientListView() {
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

      {SAMPLE_PATIENTS.length === 0 ? (
        <p>You haven't added any patients yet.</p>
      ) : (
        SAMPLE_PATIENTS.map((p) => <PatientRow key={p.id} patient={p} />)
      )}
    </div>
  );
}
