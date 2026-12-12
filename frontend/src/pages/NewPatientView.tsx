import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PatientForm from "../components/PatientForm";
import type { PatientInput } from "../types/patient";
import { createPatient } from "../api/patients";

const BLANK_INPUT: PatientInput = {
  name: "",
  age: 0,
  siteOfOnset: "bulbar",
  monthsSinceOnset: 0,
  alsfrs: { q3Swallowing: 0, q10Respiratory: 0 },
  fvcPercent: 0,
  svcPercent: 0,
  riluzoleUse: false,
};

export default function NewPatientView() {
  const [input, setInput] = useState<PatientInput>(BLANK_INPUT);
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4">
      <h1 className="text-xl font-semibold">New patient</h1>
      <PatientForm value={input} onChange={setInput} />
      <button
        type="button"
        onClick={() => createPatient(input).then(() => navigate("/patients"))}
        className="rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white"
      >
        Save
      </button>
    </div>
  );
}
