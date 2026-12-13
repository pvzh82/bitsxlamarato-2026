import type { PatientDraft } from '../types/patient';
import type { TranslationKey } from '../i18n/translations';

export function getValidationErrors(
  draft: PatientDraft,
  t: (key: TranslationKey) => string,
): string[] {
  const errors: string[] = [];
  if (!draft.name.trim()) errors.push(t('errNameRequired'));
  if (draft.age === null) errors.push(t('errAgeRequired'));
  if (draft.monthsSinceOnset === null) errors.push(t('errMonthsRequired'));
  if (draft.alsfrs.q1Speech === null) errors.push(t('errQ1Required'));
  if (draft.alsfrs.q2Salivation === null) errors.push(t('errQ2Required'));
  if (draft.alsfrs.q3Swallowing === null) errors.push(t('errQ3Required'));
  if (draft.fvcPercent === null && draft.svcPercent === null) {
    errors.push(t('fvcSvcRequired'));
  }
  return errors;
}
