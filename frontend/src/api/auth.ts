const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export interface Doctor {
  id: string;
  name: string;
}

async function post(path: string, body: unknown): Promise<Doctor> {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${path} failed (${res.status})`);
  return res.json();
}

export const signup = (name: string, email: string, password: string) =>
  post("/auth/signup", { name, email, password });

export const login = (email: string, password: string) =>
  post("/auth/login", { email, password });

export async function logout(): Promise<void> {
  await fetch(`${BASE_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}

export async function getMe(): Promise<Doctor | null> {
  const res = await fetch(`${BASE_URL}/auth/me`, { credentials: "include" });
  if (res.status === 401) return null;
  return res.json();
}
