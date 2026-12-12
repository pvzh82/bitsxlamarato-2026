import { useState, useEffect } from "react";
import AlertList from "../components/AlertList";
import { listPatients } from "../api/patients";
import { getPrediction } from "../api/prediction";
import { monthsToNearestEvent } from "../lib/alerts";
import type { Patient } from "../types/patient";

const ALERT_HORIZON_MONTHS = 12;

interface Alert {
  patient: Patient;
  monthsToEvent: number;
}

export default function HomeView() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    listPatients().then(async (patients) => {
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
    <div className="flex flex-col gap-4">
      <h1 className="text-5xl font-semibold font-display">Hello, Bob</h1>
      <h2 className="text-sm font-medium text-neutral-500">
        Patients who need attention:
      </h2>
      <AlertList alerts={alerts} />
    </div>
  );
}
