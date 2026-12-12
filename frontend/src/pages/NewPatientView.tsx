import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PatientForm from "../components/PatientForm";
import type { PatientInput } from "../types/patient";
import { createPatient } from "../api/patients";

const BLANK_INPUT: PatientInput = {
  name: "",
  age: 0,
  sexMale: false,
  siteOfOnset: "bulbar",
  monthsSinceOnset: 0,
  alsfrs: { q1Speech: 0, q2Salivation: 0, q3Swallowing: 0, r1Dyspnea: 0, r2Orthopnea: 0 },
  baseWeightKg: 0,
  fvcPercent: 0,
  svcPercent: 0,
  riluzoleUse: false,
};

export default function NewPatientView() {
  const [input, setInput] = useState<PatientInput>(BLANK_INPUT);
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <header className="border-b border-white/10 pb-6">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
          New assessment
        </span>
        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white">
          Add patient
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Enter the patient information available for this assessment.
        </p>
      </header>

      <section className="rounded-2xl border border-white/10 bg-[#121c29] p-5 shadow-xl shadow-black/10 sm:p-7">
        <div className="mb-5 border-b border-white/10 pb-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Patient information
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Fields can be updated later from the patient record.
          </p>
        </div>
        <PatientForm value={input} onChange={setInput} />
        <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={() => createPatient(input).then(() => navigate("/patients"))}
            className="w-full rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-600 sm:w-auto"
          >
            Save patient
          </button>
        </div>
      </section>
    </div>
  );
}
