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
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="rounded-2xl border border-white/10 bg-[#121c29] p-5 shadow-xl shadow-black/10">
        <div className="mb-5 border-b border-white/10 pb-4">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
            Patient record
          </span>
          <h2 className="mt-2 font-display text-lg font-semibold text-white">
            Patient details
          </h2>
        </div>
        <PatientForm value={input} onChange={setInput} />

        <button
          type="button"
          onClick={() => updatePatient(patient.id, input).then(onSaved)}
          className="mt-5 w-full rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
        >
          Save changes
        </button>
      </aside>

      <main className="flex min-w-0 flex-col gap-4">
        {status.kind === "loading" && (
          <p className="rounded-xl border border-white/10 bg-[#121c29] p-5 text-sm text-slate-300">
            Loading prediction...
          </p>
        )}

        {status.kind === "error" && (
          <div className="rounded-2xl border border-red-400/20 bg-[#121c29] p-5">
            <p className="text-sm text-red-200">{status.message}</p>
            <button
              type="button"
              onClick={() => setInput({ ...input })}
              className="mt-3 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white transition hover:bg-emerald-600"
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
            <section className="rounded-2xl border border-white/10 bg-[#121c29] p-5 shadow-xl shadow-black/10 sm:p-6">
              <div className="mb-5">
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                  Individual estimate
                </span>
                <h2 className="mt-2 font-display text-lg font-semibold text-white">
                  Risk estimate
                </h2>
              </div>
              <p className="mb-5 font-display text-lg font-medium leading-7 text-slate-100">
                {summarize(status.prediction)}
              </p>
              <RiskCurveChart data={status.prediction} />
            </section>
            <aside className="rounded-2xl border border-white/10 bg-[#121c29] p-5 shadow-xl shadow-black/10 sm:p-6">
              <h2 className="mb-4 font-display text-lg font-semibold text-white">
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
          <ul className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm leading-6 text-amber-200">
            {status.prediction.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        )}

        {status.kind === "ready" && (
          <p className="rounded-xl border border-emerald-400/15 bg-emerald-400/[0.06] p-4 text-sm leading-6 text-slate-300">
            {status.prediction.note}
          </p>
        )}
      </main>
    </div>
  );
}
