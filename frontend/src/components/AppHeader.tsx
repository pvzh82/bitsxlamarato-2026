import { NavLink, useNavigate } from "react-router-dom";
import ActivityIcon from "./icons/ActivityIcon";
import HomeIcon from "./icons/HomeIcon";
import ListIcon from "./icons/ListIcon";
import PlusIcon from "./icons/PlusIcon";
import FamilyIcon from "./icons/FamilyIcon";
import SunIcon from "./icons/SunIcon";
import ChevronRightIcon from "./icons/ChevronRightIcon";
import { useAuth } from "../context/AuthContext";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? "bg-emerald-400/10 text-emerald-300"
      : "text-slate-400 hover:bg-white/5 hover:text-white"
  }`;

export default function AppHeader() {
  const { doctor, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout().then(() => navigate("/login"));
  };

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-white/10 bg-[#0f1925] px-4 py-6 md:flex">
        <NavLink
          to="/home"
          className="mb-10 flex items-center gap-3 rounded-xl px-2 py-1 text-white"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-emerald-500 text-white shadow-lg shadow-emerald-950/30">
            <ActivityIcon size={20} />
          </span>
          <span>
            <span className="block font-display text-sm font-bold">
              BitsxMarató
            </span>
            <span className="mt-0.5 block text-xs text-slate-400">
              Clinical workspace
            </span>
          </span>
        </NavLink>

        {doctor ? (
          <nav aria-label="Main navigation" className="flex flex-col gap-2">
            <span className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              Workspace
            </span>
            <NavLink to="/home" className={linkClass}>
              <HomeIcon size={18} />
              Dashboard
            </NavLink>
            <NavLink to="/patients" className={linkClass}>
              <ListIcon size={18} />
              Patients
            </NavLink>
            <NavLink to="/patients/new" className={linkClass}>
              <PlusIcon size={18} />
              New Assessment
            </NavLink>
            <NavLink to="/family-view" className={linkClass}>
              <FamilyIcon size={18} />
              Family Support
            </NavLink>
          </nav>
        ) : (
          <nav aria-label="Main navigation" className="flex flex-col gap-2">
            <NavLink to="/login" className={linkClass}>
              Log in
            </NavLink>
            <NavLink
              to="/signup"
              className="mt-1 flex items-center justify-center rounded-xl bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-600"
            >
              Sign up
            </NavLink>
          </nav>
        )}

        <div className="mt-auto flex flex-col gap-3">
          {doctor && (
            <>
              <button
                type="button"
                className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-sm text-slate-300 transition hover:bg-white/5"
              >
                <SunIcon size={16} />
                Switch to Light Mode
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:bg-white/5"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-emerald-400/10 text-xs font-semibold text-emerald-300">
                    {doctor.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 truncate text-sm font-medium text-slate-100">
                    {doctor.name}
                  </span>
                </span>
                <ChevronRightIcon size={16} />
                <span className="sr-only">Log out</span>
              </button>
            </>
          )}
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#0f1925] px-4 py-3 md:hidden">
        <NavLink to="/home" className="font-display text-sm font-bold text-white">
          BitsxMarató
        </NavLink>
        {doctor ? (
          <NavLink
            to="/patients/new"
            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
          >
            + New patient
          </NavLink>
        ) : (
          <NavLink
            to="/login"
            className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white"
          >
            Log in
          </NavLink>
        )}
      </header>
      {doctor && (
        <nav
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-white/10 bg-[#0f1925] px-2 py-2 md:hidden"
        >
          <NavLink to="/home" className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/patients" className={linkClass}>
            Patients
          </NavLink>
        </nav>
      )}
    </>
  );
}
