import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PatientForm from "../components/PatientForm";
import type { PatientDraft, PatientInput } from "../types/patient";
import { getValidationErrors } from "../lib/validatePatient";
import { createPatient } from "../api/patients";

const BLANK_INPUT: PatientDraft = {
  name: "",
  age: null,
  sexMale: false,
  siteOfOnset: "bulbar",
  monthsSinceOnset: null,
  alsfrs: { q1Speech: null, q2Salivation: null, q3Swallowing: null, r1Dyspnea: null, r2Orthopnea: null },
  baseWeightKg: null,
  fvcPercent: null,
  svcPercent: null,
  riluzoleUse: false,
};

export default function NewPatientView() {
  const [input, setInput] = useState<PatientDraft>(BLANK_INPUT);
  const navigate = useNavigate();
  const errors = getValidationErrors(input);

  const handleSave = () => {
    if (errors.length > 0) return;
    // safe: errors.length === 0 guarantees every field below is non-null
    createPatient(input as PatientInput).then(() => navigate("/patients"));
  };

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
        {errors.length > 0 && (
          <ul className="mt-4 list-disc rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 pl-8 text-sm leading-6 text-amber-200">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex justify-end border-t border-white/10 pt-5">
          <button
            type="button"
            disabled={errors.length > 0}
            onClick={handleSave}
            className="w-full rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-emerald-950/30 transition hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-emerald-700 sm:w-auto"
          >
            Save patient
          </button>
        </div>
      </section>
    </div>
  );
}
