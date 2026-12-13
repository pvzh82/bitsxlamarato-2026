import { NavLink, useNavigate } from "react-router-dom";
import ActivityIcon from "./icons/ActivityIcon";
import HomeIcon from "./icons/HomeIcon";
import ListIcon from "./icons/ListIcon";
import PlusIcon from "./icons/PlusIcon";
import FamilyIcon from "./icons/FamilyIcon";
import SunIcon from "./icons/SunIcon";
import MoonIcon from "./icons/MoonIcon";
import GlobeIcon from "./icons/GlobeIcon";
import ChevronRightIcon from "./icons/ChevronRightIcon";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useLanguage } from "../context/LanguageContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? "bg-emerald-400/10 text-emerald-300"
      : "text-[var(--color-text-muted)] hover:bg-[var(--color-overlay)] hover:text-[var(--color-text)]"
  }`;

export default function AppHeader() {
  const { doctor, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLang, t } = useLanguage();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout().then(() => navigate("/login"));
  };

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-4 py-6 md:flex">
        <NavLink
          to="/home"
          className="mb-10 flex items-center gap-3 rounded-xl px-2 py-1 text-[var(--color-text)]"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-500 text-[var(--color-text)] shadow-lg shadow-emerald-950/30">
            <ActivityIcon size={20} />
          </span>
          <span>
            <span className="block font-display text-sm font-bold">
              ALS-Compass
            </span>
            <span className="mt-0.5 block text-xs text-[var(--color-text-muted)]">
              {t("brandSubtitle")}
            </span>
          </span>
        </NavLink>

        {doctor ? (
          <nav aria-label="Main navigation" className="flex flex-col gap-2">
            <span className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--color-text-subtle)]">
              {t("workspace")}
            </span>
            <NavLink to="/home" className={linkClass}>
              <HomeIcon size={18} />
              {t("navDashboard")}
            </NavLink>
            <NavLink to="/patients" className={linkClass}>
              <ListIcon size={18} />
              {t("navPatients")}
            </NavLink>
            <NavLink to="/patients/new" className={linkClass}>
              <PlusIcon size={18} />
              {t("navNewAssessment")}
            </NavLink>
            <NavLink to="/family-view" className={linkClass}>
              <FamilyIcon size={18} />
              {t("navFamilySupport")}
            </NavLink>
          </nav>
        ) : (
          <nav aria-label="Main navigation" className="flex flex-col gap-2">
            <NavLink to="/login" className={linkClass}>
              {t("logIn")}
            </NavLink>
            <NavLink
              to="/signup"
              className="mt-1 flex items-center justify-center rounded-xl bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-[var(--color-text)] transition hover:bg-emerald-600"
            >
              {t("signUp")}
            </NavLink>
          </nav>
        )}

        <div className="mt-auto flex flex-col gap-3">
          {doctor && (
            <>
              <button
                type="button"
                onClick={toggleLang}
                className="flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] p-3 text-left transition hover:border-emerald-400/30 hover:bg-[var(--color-overlay)] cursor-pointer"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-400/10 text-emerald-300">
                  <GlobeIcon size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[var(--color-text)]">
                    {lang === "en" ? "English" : "Català"}
                  </span>
                  <span className="block text-xs text-[var(--color-text-muted)]">
                    {lang === "en" ? "Canvia al català" : "Switch to English"}
                  </span>
                </span>
                <span className="shrink-0 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-bold text-white">
                  {lang.toUpperCase()}
                </span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] px-3 py-2.5 text-sm text-[var(--color-text-dim)] transition hover:bg-[var(--color-overlay)] cursor-pointer"
              >
                {theme === "dark" ? <SunIcon size={16} /> : <MoonIcon size={16} />}
                {theme === "dark" ? t("switchToLight") : t("switchToDark")}
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-overlay-faint)] p-3 text-left transition hover:bg-[var(--color-overlay)]"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-400/10 text-xs font-semibold text-emerald-300">
                    {doctor.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 truncate text-sm font-medium text-[var(--color-text-base)]">
                    {doctor.name}
                  </span>
                </span>
                <ChevronRightIcon size={16} />
                <span className="sr-only">{t("logOut")}</span>
              </button>
            </>
          )}
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-4 py-3 md:hidden">
        <NavLink
          to="/home"
          className="font-display text-sm font-bold text-[var(--color-text)]"
        >
          ALS-Compass
        </NavLink>
        {doctor ? (
          <NavLink
            to="/patients/new"
            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-[var(--color-text)]"
          >
            {t("newPatientShort")}
          </NavLink>
        ) : (
          <NavLink
            to="/login"
            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-[var(--color-text)]"
          >
            {t("logIn")}
          </NavLink>
        )}
      </header>
      {doctor && (
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-2 py-2 md:hidden"
        >
          <NavLink to="/home" className={linkClass}>
            {t("navDashboard")}
          </NavLink>
          <NavLink to="/patients" className={linkClass}>
            {t("navPatients")}
          </NavLink>
        </nav>
      )}
    </>
  );
}
