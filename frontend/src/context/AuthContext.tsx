import { createContext, useContext, useState, useEffect } from "react";
import * as authApi from "../api/auth";
import type { Doctor } from "../api/auth";

interface AuthValue {
  doctor: Doctor | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authApi.getMe().then((d) => {
      setDoctor(d);
      setLoading(false);
    });
  }, []);

  const value: AuthValue = {
    doctor,
    loading,
    login: async (email, password) =>
      setDoctor(await authApi.login(email, password)),
    signup: async (name, email, password) =>
      setDoctor(await authApi.signup(name, email, password)),
    logout: async () => {
      await authApi.logout();
      setDoctor(null);
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
