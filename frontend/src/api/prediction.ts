import type { PatientInput, PredictionResponse } from "../types/patient";

const TIMES_MONTHS = [0, 6, 12, 18, 24];

export async function getPrediction(
  input: PatientInput,
): Promise<PredictionResponse> {
  const gastroRate = 0.02 + (4 - input.alsfrs.q3Swallowing) * 0.015;
  const nivRate =
    0.02 +
    (4 - input.alsfrs.q10Respiratory) * 0.012 +
    Math.max(0, 70 - input.fvcPercent) * 0.001;

  const cifGastrostomy = TIMES_MONTHS.map((t) => 1 - Math.exp(-gastroRate * t));
  const cifNiv = TIMES_MONTHS.map((t) => 1 - Math.exp(-nivRate * t));

  const drivers = [
    {
      feature: "Q3 Swallowing",
      contribution: (4 - input.alsfrs.q3Swallowing) * 0.1,
    },
    {
      feature: "Q10 Respiratory",
      contribution: -(4 - input.alsfrs.q10Respiratory) * 0.1,
    },
    {
      feature: "FVC %",
      contribution: -Math.max(0, 70 - input.fvcPercent) * 0.01,
    },
  ];

  return { timesMonths: TIMES_MONTHS, cifGastrostomy, cifNiv, drivers };
}
