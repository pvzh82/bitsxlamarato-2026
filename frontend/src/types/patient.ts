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

// Same shape as PatientInput, but the fields with no clinically neutral default
// (age, months since onset, the 3 required ALSFRS items) may also be null while
// the form is being filled in. Never sent to the backend as-is — validate with
// getValidationErrors() first, which guarantees these are non-null once it
// returns no errors.
export interface PatientDraft {
  name: string;
  age: number | null;
  sexMale: boolean;
  siteOfOnset: 'bulbar' | 'limb' | 'bulbar_and_limb';
  monthsSinceOnset: number | null;
  alsfrs: {
    q1Speech: number | null;
    q2Salivation: number | null;
    q3Swallowing: number | null;
    r1Dyspnea: number | null;
    r2Orthopnea: number | null;
  };
  baseWeightKg: number | null;
  fvcPercent: number | null;
  svcPercent: number | null;
  riluzoleUse: boolean;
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
