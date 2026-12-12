import { useState, useEffect, useRef } from "react";
import PatientForm from "./PatientForm";
import RiskCurveChart from "./RiskCurveChart";
import DriverList from "./DriverList";
import NotApplicableNotice from "./NotApplicableNotice";
import { updatePatient } from "../api/patients";
import { getPrediction, PredictionInputError } from "../api/prediction";
import type {
  Patient,
  PatientInput,
  PredictionResponse,
} from "../types/patient";

interface PatientDashboardProps {
  patient: Patient;
  onSaved: (patient: Patient) => void;
}

function summarize(
  prediction: PredictionResponse & { eligible: true },
): string {
  const { timesMonths, cifGastrostomy, cifNiv } = prediction;
  for (let i = 0; i < timesMonths.length; i++) {
    if (cifGastrostomy[i] > cifNiv[i]) {
      return `At ${timesMonths[i]} months, nutrition-event risk exceeds respiratory-event risk`;
    }
    if (cifNiv[i] > cifGastrostomy[i]) {
      return `At ${timesMonths[i]} months, respiratory-event risk exceeds nutrition-event risk`;
    }
  }
  return "Similar risk between nutrition and respiratory events";
}

type Status =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; prediction: PredictionResponse };

export default function PatientDashboard({
  patient,
  onSaved,
}: PatientDashboardProps) {
  const [input, setInput] = useState<PatientInput>(patient);
  const [status, setStatus] = useState<Status>({ kind: "loading" });
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setStatus({ kind: "loading" });
      getPrediction(input, controller.signal)
        .then((prediction) => {
          if (!controller.signal.aborted)
            setStatus({ kind: "ready", prediction });
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          const message =
            err instanceof PredictionInputError
              ? "Invalid input — check the form."
              : "Could not reach the prediction service.";
          setStatus({ kind: "error", message });
        });
    }, 400);
    return () => clearTimeout(timeout);
  }, [input]);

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
        {status.kind === "loading" && <p>Loading prediction...</p>}

        {status.kind === "error" && (
          <div className="glass-panel rounded-xl p-5">
            <p>{status.message}</p>
            <button
              type="button"
              onClick={() => setInput({ ...input })}
              className="mt-2 rounded-lg bg-emerald-700 px-3 py-1.5 text-sm text-white"
            >
              Retry
            </button>
          </div>
        )}

        {status.kind === "ready" && !status.prediction.eligible && (
          <NotApplicableNotice
            ineligibleReasons={status.prediction.ineligibleReasons}
          />
        )}

        {status.kind === "ready" && status.prediction.eligible && (
          <>
            <section className="glass-panel rounded-xl p-5">
              <h2 className="mb-3 font-display text-lg font-semibold">
                Risk estimate
              </h2>
              <p className="mb-4 font-display text-xl font-semibold">
                {summarize(status.prediction)}
              </p>
              <RiskCurveChart data={status.prediction} />
            </section>
            <aside className="glass-panel rounded-xl p-5">
              <h2 className="mb-4 font-display text-lg font-semibold">
                Factors
              </h2>
              <DriverList
                drivers={status.prediction.drivers}
                driversAvailable={status.prediction.driversAvailable}
              />
            </aside>
          </>
        )}

        {status.kind === "ready" && status.prediction.warnings.length > 0 && (
          <ul className="glass-panel rounded-lg p-3 text-sm text-amber-200">
            {status.prediction.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}

        {status.kind === "ready" && (
          <p className="glass-panel rounded-lg p-3 text-sm text-emerald-100">
            {status.prediction.note}
          </p>
        )}
      </main>
    </div>
  );
}
