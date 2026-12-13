import { useState, useEffect } from "react";
import AlertList from "../components/AlertList";
import { listPatients } from "../api/patients";
import { getPrediction } from "../api/prediction";
import { monthsToNearestEvent } from "../lib/alerts";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import type { Patient } from "../types/patient";

const ALERT_HORIZON_MONTHS = 12;

interface Alert {
  patient: Patient;
  monthsToEvent: number;
}

export default function HomeView() {
  const { doctor } = useAuth();
  const { t } = useLanguage();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [patientCount, setPatientCount] = useState<number | null>(null);

  useEffect(() => {
    listPatients().then(async (patients) => {
      setPatientCount(patients.length);
      const settled = await Promise.allSettled(
        patients.map(async (patient) => {
          const prediction = await getPrediction(patient);
          if (!prediction.eligible) return null;
          const monthsToEvent = monthsToNearestEvent(prediction);
          if (monthsToEvent === null) return null;
          return { patient, monthsToEvent };
        }),
      );
      const filtered = settled
        .filter(
          (r): r is PromiseFulfilledResult<Alert> =>
            r.status === "fulfilled" && r.value !== null,
        )
        .map((r) => r.value)
        .filter((a) => a.monthsToEvent <= ALERT_HORIZON_MONTHS);
      filtered.sort((a, b) => a.monthsToEvent - b.monthsToEvent);
      setAlerts(filtered);
    });
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2 border-b border-[var(--color-border)] pb-6">
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
          {t("clinicalOverview")}
        </span>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--color-text)] sm:text-4xl">
          {t("helloName", { name: doctor?.name ?? "" })}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-[var(--color-text-muted)]">
          {t("homeIntro")}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl shadow-black/10">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">{t("activePatients")}</p>
          <p className="mt-2 font-display text-3xl font-semibold text-[var(--color-text)]">
            {patientCount ?? "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl shadow-black/10">
          <p className="text-xs font-medium text-[var(--color-text-muted)]">{t("needsAttention")}</p>
          <p className="mt-2 font-display text-3xl font-semibold text-amber-300">
            {alerts.length}
          </p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(260px,0.8fr)]">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl shadow-black/10 sm:p-6">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-[var(--color-text)]">
                {t("patientsNeedingAttention")}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                {t("predictedWithinMonths", { n: ALERT_HORIZON_MONTHS })}
              </p>
            </div>
            <span className="rounded-lg border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-sm font-semibold text-emerald-300">
              {alerts.length}
            </span>
          </div>
          <AlertList alerts={alerts} />
        </div>

        <aside className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-xl shadow-black/10 sm:p-6">
          <span className="mb-3 grid size-9 place-items-center rounded-lg bg-emerald-400/10 text-emerald-300">
            <span aria-hidden="true">i</span>
          </span>
          <h2 className="font-display text-base font-semibold text-[var(--color-text)]">
            {t("aboutEstimates")}
          </h2>
          <p className="mt-2 text-sm leading-6 text-[var(--color-text-muted)]">
            {t("aboutEstimatesBody")}
          </p>
        </aside>
      </section>
    </div>
  );
}
