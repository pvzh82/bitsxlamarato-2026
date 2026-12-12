import type { PatientInput, PredictionResponse } from "../types/patient";

const TIMES_MONTHS = [0, 6, 12, 18, 24];

export async function getPrediction(
  input: PatientInput,
): Promise<PredictionResponse> {
  const r1 = input.alsfrs.r1Dyspnea ?? 4;
  const r2 = input.alsfrs.r2Orthopnea ?? 4;
  const fvc = input.fvcPercent ?? input.svcPercent ?? 100;

  const respiratoryScore = (4 - r1 + (4 - r2)) / 2;
  const gastroRate = 0.02 + (4 - input.alsfrs.q3Swallowing) * 0.015;
  const nivRate = 0.02 + respiratoryScore * 0.012 + Math.max(0, 70 - fvc) * 0.001;

  const cifGastrostomy = TIMES_MONTHS.map((t) => 1 - Math.exp(-gastroRate * t));
  const cifNiv = TIMES_MONTHS.map((t) => 1 - Math.exp(-nivRate * t));

  const drivers = [
    { feature: "Q3 Swallowing", contribution: (4 - input.alsfrs.q3Swallowing) * 0.1 },
    { feature: "R1 Dyspnea / R2 Orthopnea", contribution: -respiratoryScore * 0.1 },
    { feature: "FVC %", contribution: -Math.max(0, 70 - fvc) * 0.01 },
  ];

  return {
    eligible: true,
    ineligibleReasons: [],
    warnings: ["Illustrative mock — not the real model."],
    models: { nutrition: "mock", respiratory: "mock" },
    note: "Mock prediction for offline demo use only.",
    timesMonths: TIMES_MONTHS,
    cifGastrostomy,
    cifNiv,
    cifDeath: null,
    horizonMonths: null,
    competingEventsModeled: ["N", "R"],
    nutritionRiskScore: gastroRate,
    respiratoryRiskScore: nivRate,
    nutritionPercentile: null,
    respiratoryPercentile: null,
    drivers,
    driversAvailable: true,
  };
}
