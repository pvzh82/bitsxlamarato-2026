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
    r1Dyspnea: number;
    r2Orthopnea: number;
  };
  baseWeightKg: number;
  fvcPercent: number;
  svcPercent: number;
  riluzoleUse: boolean;
}

export interface Patient extends PatientInput {
  id: string;
  createdAt: string;
}

export interface PredictionResponse {
  timesMonths: number[];
  cifGastrostomy: number[];
  cifNiv: number[];
  drivers: { feature: string; contribution: number }[];
}
