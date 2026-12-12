import { NavLink } from "react-router-dom";
import InfoIcon from "./icons/InfoIcon";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium transition ${
    isActive ? "bg-white/20 text-white" : "text-white/70 hover:text-white"
  }`;

export default function AppHeader() {
  return (
    <header className="mb-4 flex items-center justify-between bg-gradient-to-r from-brand-from to-brand-to px-6 py-3 text-white rounded-2xl">
      <span className="font-display text-lg font-bold">BitsxMarató</span>

      <nav className="flex gap-1 rounded-full bg-black/10 p-1">
        <NavLink to="/home" className={linkClass}>
          Home
        </NavLink>
        <NavLink to="/patients" className={linkClass}>
          Patients
        </NavLink>
      </nav>

      <span className="flex items-center gap-1.5 rounded-full border border-white/30 px-3 py-1 text-xs font-medium">
        Simulated model · Research use only
        <InfoIcon
          size={14}
          title="This prediction comes from a model still in development. Not a clinical recommendation."
        />
      </span>
    </header>
  );
}
