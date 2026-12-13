import type { FocusEvent } from 'react';
import type { PatientDraft } from '../types/patient';
import InfoIcon from './icons/InfoIcon';

interface PatientFormProps {
  value: PatientDraft;
  onChange: (next: PatientDraft) => void;
}

const rowClass =
  'flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#172331] px-3 py-2 text-sm text-slate-200';

const controlClass =
  'min-w-0 rounded-lg border border-white/10 bg-[#0f1925] px-2.5 py-1.5 text-sm text-slate-100 outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20';

const selectOnFocus = (e: FocusEvent<HTMLInputElement>) => e.target.select();

interface NumberFieldProps {
  className?: string;
  value: number | null;
  min: number;
  max: number;
  integer?: boolean;
  disabled?: boolean;
  placeholder?: string;
  onChangeValue: (next: number | null) => void;
}

// Two-phase clamp: on every keystroke we only cap the ceiling (blocks 9999
// outright while typing). The floor and rounding are only applied on blur,
// otherwise a min like 20 would snap "2" to "20" before you can type the "5"
// in "25".
function NumberField({
  className,
  value,
  min,
  max,
  integer,
  disabled,
  placeholder,
  onChangeValue,
}: NumberFieldProps) {
  return (
    <input
      className={className}
      type="number"
      min={min}
      max={max}
      disabled={disabled}
      placeholder={placeholder}
      value={value ?? ''}
      onFocus={selectOnFocus}
      onChange={(e) => {
        const raw = e.target.value;
        if (raw === '') {
          onChangeValue(null);
          return;
        }
        const n = Number(raw);
        if (Number.isNaN(n)) return;
        onChangeValue(Math.min(n, max));
      }}
      onBlur={(e) => {
        if (e.target.value === '') return;
        const n = Number(e.target.value);
        if (Number.isNaN(n)) return;
        const rounded = integer ? Math.round(n) : n;
        onChangeValue(Math.min(max, Math.max(min, rounded)));
      }}
    />
  );
}

export default function PatientForm({ value, onChange }: PatientFormProps) {
  const pulmonaryMissing = value.fvcPercent === null && value.svcPercent === null;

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
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={1}
          max={120}
          integer
          value={value.age}
          onChangeValue={(age) => onChange({ ...value, age })}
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
              siteOfOnset: e.target.value as PatientDraft['siteOfOnset'],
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
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0.1}
          max={600}
          value={value.monthsSinceOnset}
          onChangeValue={(monthsSinceOnset) => onChange({ ...value, monthsSinceOnset })}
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
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0}
          max={4}
          integer
          value={value.alsfrs.q1Speech}
          onChangeValue={(q1Speech) =>
            onChange({ ...value, alsfrs: { ...value.alsfrs, q1Speech } })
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
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0}
          max={4}
          integer
          value={value.alsfrs.q2Salivation}
          onChangeValue={(q2Salivation) =>
            onChange({ ...value, alsfrs: { ...value.alsfrs, q2Salivation } })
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
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0}
          max={4}
          integer
          value={value.alsfrs.q3Swallowing}
          onChangeValue={(q3Swallowing) =>
            onChange({ ...value, alsfrs: { ...value.alsfrs, q3Swallowing } })
          }
        />
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          R1 Dyspnea
          <InfoIcon
            size={14}
            title="ALSFRS-R item: breathlessness, 0 (constant, at rest) to 4 (none). ALSFRS-R only; mark Unknown if not assessed."
          />
        </span>
        <span className="flex items-center gap-2">
          <NumberField
            className={`${controlClass} w-16 text-right`}
            min={0}
            max={4}
            integer
            disabled={value.alsfrs.r1Dyspnea === null}
            value={value.alsfrs.r1Dyspnea}
            onChangeValue={(r1Dyspnea) =>
              onChange({ ...value, alsfrs: { ...value.alsfrs, r1Dyspnea } })
            }
          />
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              checked={value.alsfrs.r1Dyspnea === null}
              onChange={(e) =>
                onChange({
                  ...value,
                  alsfrs: { ...value.alsfrs, r1Dyspnea: e.target.checked ? null : 0 },
                })
              }
            />
            Unknown
          </label>
        </span>
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          R2 Orthopnea
          <InfoIcon
            size={14}
            title="ALSFRS-R item: breathlessness lying down, 0 (unable to sleep lying down) to 4 (none). ALSFRS-R only; mark Unknown if not assessed."
          />
        </span>
        <span className="flex items-center gap-2">
          <NumberField
            className={`${controlClass} w-16 text-right`}
            min={0}
            max={4}
            integer
            disabled={value.alsfrs.r2Orthopnea === null}
            value={value.alsfrs.r2Orthopnea}
            onChangeValue={(r2Orthopnea) =>
              onChange({ ...value, alsfrs: { ...value.alsfrs, r2Orthopnea } })
            }
          />
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              checked={value.alsfrs.r2Orthopnea === null}
              onChange={(e) =>
                onChange({
                  ...value,
                  alsfrs: { ...value.alsfrs, r2Orthopnea: e.target.checked ? null : 0 },
                })
              }
            />
            Unknown
          </label>
        </span>
      </label>

      <label className={rowClass}>
        <span>Weight (kg)</span>
        <span className="flex items-center gap-2">
          <NumberField
            className={`${controlClass} w-16 text-right`}
            min={20}
            max={300}
            disabled={value.baseWeightKg === null}
            value={value.baseWeightKg}
            onChangeValue={(baseWeightKg) => onChange({ ...value, baseWeightKg })}
          />
          <label className="flex items-center gap-1 text-xs">
            <input
              type="checkbox"
              checked={value.baseWeightKg === null}
              onChange={(e) =>
                onChange({ ...value, baseWeightKg: e.target.checked ? null : 20 })
              }
            />
            Unknown
          </label>
        </span>
      </label>

      <label className={rowClass}>
        <span>FVC %</span>
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0}
          max={160}
          placeholder="—"
          value={value.fvcPercent}
          onChangeValue={(fvcPercent) => onChange({ ...value, fvcPercent })}
        />
      </label>

      <label className={rowClass}>
        <span>SVC %</span>
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0}
          max={160}
          placeholder="—"
          value={value.svcPercent}
          onChangeValue={(svcPercent) => onChange({ ...value, svcPercent })}
        />
      </label>
      <p className="text-xs text-neutral-400">
        If both are entered, FVC is used.
        {pulmonaryMissing && (
          <span className="ml-1 text-amber-500">Enter FVC or SVC — at least one is required.</span>
        )}
      </p>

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
