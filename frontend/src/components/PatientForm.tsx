import type { PatientInput } from '../types/patient';
import InfoIcon from './icons/InfoIcon';

interface PatientFormProps {
  value: PatientInput;
  onChange: (next: PatientInput) => void;
}

const rowClass =
  'flex items-center justify-between gap-3 rounded-xl border border-emerald-900/10 bg-emerald-50 px-3 py-2 text-sm text-neutral-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-50';

const controlClass =
  'min-w-0 rounded-lg border border-emerald-900/15 bg-white px-2.5 py-1.5 text-sm text-neutral-900 outline-none focus:ring-2 focus:ring-emerald-500 dark:border-emerald-700 dark:bg-[#071b14] dark:text-neutral-100';

export default function PatientForm({ value, onChange }: PatientFormProps) {
  return (
    <div className="flex flex-col gap-2">
      <label className={rowClass}>
        <span>Name</span>
        <input
          className={`${controlClass} w-28`}
          type="text"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </label>

      <label className={rowClass}>
        <span>Age</span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          value={value.age}
          onChange={(e) => onChange({ ...value, age: Number(e.target.value) })}
        />
      </label>

      <label className={rowClass}>
        <span>Sex</span>
        <select
          className={`${controlClass} w-28`}
          value={value.sexMale ? 'male' : 'female'}
          onChange={(e) => onChange({ ...value, sexMale: e.target.value === 'male' })}
        >
          <option value="female">Female</option>
          <option value="male">Male</option>
        </select>
      </label>

      <label className={rowClass}>
        <span>Site of onset</span>
        <select
          className={`${controlClass} w-32`}
          value={value.siteOfOnset}
          onChange={(e) =>
            onChange({
              ...value,
              siteOfOnset: e.target.value as PatientInput['siteOfOnset'],
            })
          }
        >
          <option value="bulbar">Bulbar</option>
          <option value="limb">Limb</option>
          <option value="bulbar_and_limb">Bulbar and limb</option>
        </select>
      </label>

      <label className={rowClass}>
        <span>Months since onset</span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          value={value.monthsSinceOnset}
          onChange={(e) =>
            onChange({ ...value, monthsSinceOnset: Number(e.target.value) })
          }
        />
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          Q1 Speech
          <InfoIcon
            size={14}
            title="ALSFRS item: speech clarity, 0 (unintelligible) to 4 (normal)."
          />
        </span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={4}
          value={value.alsfrs.q1Speech}
          onChange={(e) =>
            onChange({
              ...value,
              alsfrs: { ...value.alsfrs, q1Speech: Number(e.target.value) },
            })
          }
        />
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          Q2 Salivation
          <InfoIcon
            size={14}
            title="ALSFRS item: excess saliva, 0 (severe drooling) to 4 (normal)."
          />
        </span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={4}
          value={value.alsfrs.q2Salivation}
          onChange={(e) =>
            onChange({
              ...value,
              alsfrs: { ...value.alsfrs, q2Salivation: Number(e.target.value) },
            })
          }
        />
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          Q3 Swallowing
          <InfoIcon
            size={14}
            title="ALSFRS-R item: ability to swallow, 0 (tube feeding only) to 4 (normal eating habits)."
          />
        </span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={4}
          value={value.alsfrs.q3Swallowing}
          onChange={(e) =>
            onChange({
              ...value,
              alsfrs: {
                ...value.alsfrs,
                q3Swallowing: Number(e.target.value),
              },
            })
          }
        />
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          R1 Dyspnea
          <InfoIcon
            size={14}
            title="ALSFRS-R item: breathlessness, 0 (constant, at rest) to 4 (none)."
          />
        </span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={4}
          value={value.alsfrs.r1Dyspnea}
          onChange={(e) =>
            onChange({
              ...value,
              alsfrs: { ...value.alsfrs, r1Dyspnea: Number(e.target.value) },
            })
          }
        />
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          R2 Orthopnea
          <InfoIcon
            size={14}
            title="ALSFRS-R item: breathlessness lying down, 0 (unable to sleep lying down) to 4 (none)."
          />
        </span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={4}
          value={value.alsfrs.r2Orthopnea}
          onChange={(e) =>
            onChange({
              ...value,
              alsfrs: { ...value.alsfrs, r2Orthopnea: Number(e.target.value) },
            })
          }
        />
      </label>

      <label className={rowClass}>
        <span>Weight (kg)</span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          value={value.baseWeightKg}
          onChange={(e) =>
            onChange({ ...value, baseWeightKg: Number(e.target.value) })
          }
        />
      </label>

      <label className={rowClass}>
        <span>FVC %</span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={100}
          value={value.fvcPercent}
          onChange={(e) =>
            onChange({ ...value, fvcPercent: Number(e.target.value) })
          }
        />
      </label>

      <label className={rowClass}>
        <span>SVC %</span>
        <input
          className={`${controlClass} w-20 text-right`}
          type="number"
          min={0}
          max={100}
          value={value.svcPercent}
          onChange={(e) =>
            onChange({ ...value, svcPercent: Number(e.target.value) })
          }
        />
      </label>

      <label className={rowClass}>
        <span>Riluzole use</span>
        <input
          className="size-4 accent-emerald-600"
          type="checkbox"
          checked={value.riluzoleUse}
          onChange={(e) =>
            onChange({ ...value, riluzoleUse: e.target.checked })
          }
        />
      </label>
    </div>
  );
}
