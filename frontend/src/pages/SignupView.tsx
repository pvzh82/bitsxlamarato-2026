import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";

export default function SignupView() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { signup } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await signup(name, email, password);
      navigate("/home");
    } catch {
      setError(t("signupFailed"));
    }
  };

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center gap-5">
      <header>
        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
          {t("researchPrototypeTag")}
        </span>
        <h1 className="mt-2 font-display text-3xl font-semibold text-[var(--color-text)]">
          {t("createAccount")}
        </h1>
      </header>
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 shadow-xl shadow-black/10"
      >
        <input
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-3 py-2.5 text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-subtle)] focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
          type="text"
          placeholder={t("namePlaceholder")}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <input
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-3 py-2.5 text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-subtle)] focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
          type="email"
          placeholder={t("emailPlaceholder")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-3 py-2.5 text-sm text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-subtle)] focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/10"
          type="password"
          placeholder={t("passwordPlaceholder")}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-[var(--color-text)] transition hover:bg-emerald-600"
        >
          {t("signUp")}
        </button>
      </form>
      <p className="text-center text-sm text-[var(--color-text-muted)]">
        {t("alreadyHaveAccount")}{" "}
        <Link to="/login" className="text-emerald-400">
          {t("logIn")}
        </Link>
      </p>
    </div>
  );
}
