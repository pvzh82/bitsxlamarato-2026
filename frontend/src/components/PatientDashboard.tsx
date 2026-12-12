import { useState } from "react";
import PatientForm from "./PatientForm";
import RiskCurveChart from "./RiskCurveChart";
import DriverList from "./DriverList";
import type {
  Patient,
  PatientInput,
  PredictionResponse,
} from "../types/patient";

interface PatientDashboardProps {
  patient: Patient;
  onSaved: (patient: Patient) => void;
}

function summarize(prediction: PredictionResponse): string {
  const { timesMonths, cifGastrostomy, cifNiv } = prediction;

  for (let i = 0; i < timesMonths.length; i++) {
    if (cifGastrostomy[i] > cifNiv[i]) {
      return `At ${timesMonths[i]} months, gastrostomy risk exceeds NIV risk`;
    }
    if (cifNiv[i] > cifGastrostomy[i]) {
      return `At ${timesMonths[i]} months, NIV risk exceeds gastrostomy risk`;
    }
  }

  return "Similar risk between gastrostomy and NIV";
}

const SAMPLE_PREDICTION: PredictionResponse = {
  timesMonths: [0, 6, 12, 18, 24],
  cifGastrostomy: [0, 0.259, 0.451, 0.593, 0.699],
  cifNiv: [0, 0.199, 0.359, 0.486, 0.589],
  drivers: [
    { feature: "Q3 Swallowing", contribution: 0.2 },
    { feature: "Q10 Respiratory", contribution: -0.1 },
    { feature: "FVC %", contribution: -0.05 },
  ],
};

function fakePredict(_input: PatientInput): PredictionResponse {
  return SAMPLE_PREDICTION;
}

export default function PatientDashboard({
  patient,
  onSaved,
}: PatientDashboardProps) {
  const [input, setInput] = useState<PatientInput>(patient);
  const prediction = fakePredict(input);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)_320px]">
      <aside className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-900">
        <h2 className="mb-4 font-display text-lg font-semibold">
          Patient details
        </h2>
        <PatientForm value={input} onChange={setInput} />

        <button
          type="button"
          onClick={() => onSaved(patient)}
          className="mt-5 w-full rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
        >
          Save
        </button>
      </aside>

      <main className="flex min-w-0 flex-col gap-4">
        <section className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-900">
          <h2 className="mb-3 font-display text-lg font-semibold">
            Risk estimate
          </h2>
          <p className="mb-4 font-display text-xl font-semibold">
            {summarize(prediction)}
          </p>
          <RiskCurveChart data={prediction} />
        </section>

        <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">
          Prediction is simulated and based on a model in development.
        </p>
      </main>

      <aside className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-700 dark:bg-neutral-900">
        <h2 className="mb-4 font-display text-lg font-semibold">Factors</h2>
        <DriverList drivers={prediction.drivers} />
      </aside>
    </div>
  );
}
