import { useState, useEffect } from "react";
import PatientForm from "./PatientForm";
import RiskCurveChart from "./RiskCurveChart";
import DriverList from "./DriverList";
import { updatePatient } from "../api/patients";
import { getPrediction } from "../api/prediction";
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

export default function PatientDashboard({
  patient,
  onSaved,
}: PatientDashboardProps) {
  const [input, setInput] = useState<PatientInput>(patient);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);

  useEffect(() => {
    getPrediction(input).then(setPrediction);
  }, [input]);

  if (!prediction) return null;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[320px_minmax(0,1fr)_320px]">
      <aside className="glass-panel rounded-xl p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">
          Patient details
        </h2>
        <PatientForm value={input} onChange={setInput} />

        <button
          type="button"
          onClick={() => updatePatient(patient.id, input).then(onSaved)}
          className="mt-5 w-full rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800"
        >
          Save
        </button>
      </aside>

      <main className="flex min-w-0 flex-col gap-4">
        <section className="glass-panel rounded-xl p-5">
          <h2 className="mb-3 font-display text-lg font-semibold">
            Risk estimate
          </h2>
          <p className="mb-4 font-display text-xl font-semibold">
            {summarize(prediction)}
          </p>
          <RiskCurveChart data={prediction} />
        </section>

        <p className="glass-panel rounded-lg p-3 text-sm text-emerald-100">
          Prediction is simulated and based on a model in development.
        </p>
      </main>

      <aside className="glass-panel rounded-xl p-5">
        <h2 className="mb-4 font-display text-lg font-semibold">Factors</h2>
        <DriverList drivers={prediction.drivers} />
      </aside>
    </div>
  );
}
