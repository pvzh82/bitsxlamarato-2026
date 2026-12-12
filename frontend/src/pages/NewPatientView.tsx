import PatientDashboard from "../components/PatientDashboard";
import type { Patient } from "../types/patient";

const SAMPLE_PATIENT: Patient = {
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

export default function NewPatientView() {
  return <PatientDashboard patient={SAMPLE_PATIENT} onSaved={() => {}} />;
}
