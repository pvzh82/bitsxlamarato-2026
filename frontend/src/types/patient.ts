export interface PatientInput {
  name: string;
  age: number;
  sexMale: boolean;
  siteOfOnset: 'bulbar' | 'limb' | 'bulbar_and_limb';
  monthsSinceOnset: number;
  alsfrs: {
    q1Speech: number;
    q2Salivation: number;
    q3Swallowing: number;
    r1Dyspnea: number | null;
    r2Orthopnea: number | null;
  };
  baseWeightKg: number | null;
  fvcPercent: number | null;
  svcPercent: number | null;
  riluzoleUse: boolean;
}

export interface Patient extends PatientInput {
  id: string;
  createdAt: string;
}

interface PredictionBase {
  ineligibleReasons: string[];
  warnings: string[];
  models: Record<string, string>;
  note: string;
}

export type PredictionResponse =
  | (PredictionBase & { eligible: false })
  | (PredictionBase & {
      eligible: true;
      timesMonths: number[];
      cifGastrostomy: number[];
      cifNiv: number[];
      cifDeath: number[] | null;
      horizonMonths: number | null;
      competingEventsModeled: string[];
      nutritionRiskScore: number;
      respiratoryRiskScore: number;
      nutritionPercentile: number | null;
      respiratoryPercentile: number | null;
      drivers: { feature: string; contribution: number }[];
      driversAvailable: boolean;
    });
