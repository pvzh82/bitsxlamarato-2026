export interface PatientInput {
  name: string;
  age: number;
  siteOfOnset: 'bulbar' | 'limb' | 'bulbar_and_limb';
  monthsSinceOnset: number;
  alsfrs: {
    q3Swallowing: number;
    q10Respiratory: number;
  };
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
