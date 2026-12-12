import { useState } from 'react';
import PatientForm from '../components/PatientForm';
import type { PatientInput } from '../types/patient';

const DEFAULT_INPUT: PatientInput = {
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
  const [input, setInput] = useState<PatientInput>(DEFAULT_INPUT);
  return <PatientForm value={input} onChange={setInput} />;
}
