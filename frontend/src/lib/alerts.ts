import type { PredictionResponse } from "../types/patient";

export const EVENT_THRESHOLD = 0.5;

export function monthsToNearestEvent(
  prediction: PredictionResponse & { eligible: true },
): number | null {
  for (let i = 0; i < prediction.timesMonths.length; i++) {
    if (
      prediction.cifGastrostomy[i] >= EVENT_THRESHOLD ||
      prediction.cifNiv[i] >= EVENT_THRESHOLD
    ) {
      return prediction.timesMonths[i];
    }
  }
  return null;
}
