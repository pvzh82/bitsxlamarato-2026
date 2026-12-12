import AlertList from "../components/AlertList";
import type { Patient } from "../types/patient";

const PATIENT_A: Patient = {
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
};

const PATIENT_B: Patient = {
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
};

const SAMPLE_ALERTS = [
  { patient: PATIENT_A, monthsToEvent: 6 },
  { patient: PATIENT_B, monthsToEvent: 20 },
];

export default function HomeView() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-5xl font-semibold font-display">Hello, Bob</h1>
      <h2 className="text-sm font-medium text-neutral-500">
        Patients who need attention:
      </h2>
      <AlertList alerts={SAMPLE_ALERTS} />
    </div>
  );
}
