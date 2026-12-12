import PatientDashboard from '../components/PatientDashboard';
import type { Patient } from '../types/patient';

const SAMPLE_PATIENT: Patient = {
  id: '0',
  createdAt: new Date().toISOString(),
  name: 'Bob',
  age: 55,
  siteOfOnset: 'bulbar',
  monthsSinceOnset: 10,
  alsfrs: { q3Swallowing: 2, q10Respiratory: 3 },
  fvcPercent: 65,
  svcPercent: 70,
  riluzoleUse: true,
};

export default function PatientDetailView() {
  return <PatientDashboard patient={SAMPLE_PATIENT} onSaved={() => {}} />;
}
