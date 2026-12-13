import type { PatientDraft } from '../types/patient';

export function getValidationErrors(draft: PatientDraft): string[] {
  const errors: string[] = [];
  if (!draft.name.trim()) errors.push('Name is required.');
  if (draft.age === null) errors.push('Age is required.');
  if (draft.monthsSinceOnset === null) errors.push('Months since onset is required.');
  if (draft.alsfrs.q1Speech === null) errors.push('Q1 Speech is required.');
  if (draft.alsfrs.q2Salivation === null) errors.push('Q2 Salivation is required.');
  if (draft.alsfrs.q3Swallowing === null) errors.push('Q3 Swallowing is required.');
  if (draft.fvcPercent === null && draft.svcPercent === null) {
    errors.push('Enter FVC or SVC — at least one is required.');
  }
  return errors;
}
