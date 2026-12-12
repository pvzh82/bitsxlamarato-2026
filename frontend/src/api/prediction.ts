import type { PatientInput, PredictionResponse } from "../types/patient";
import { getPrediction as getMockPrediction } from "./mockPrediction";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export class PredictionInputError extends Error {
  body: unknown;
  constructor(body: unknown) {
    super("Invalid prediction input");
    this.body = body;
  }
}

export async function getPrediction(
  input: PatientInput,
  signal?: AbortSignal,
): Promise<PredictionResponse> {
  if (USE_MOCK) return getMockPrediction(input);

  const { name: _name, riluzoleUse: _riluzole, ...modelInput } = input;
  const res = await fetch(`${API_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(modelInput),
    signal,
  });
  if (res.status === 422) throw new PredictionInputError(await res.json());
  if (!res.ok) throw new Error(`Prediction failed (${res.status})`);
  return res.json();
}
