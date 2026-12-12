import type { PatientInput } from '../types/patient';

interface PatientFormProps {
  value: PatientInput;
  onChange: (next: PatientInput) => void;
}

export default function PatientForm({ value, onChange }: PatientFormProps) {
  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1">
        Name
        <input
          type="text"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </label>

      <label className="flex flex-col gap-1">
        Age
        <input
          type="number"
          min={0}
          value={value.age}
          onChange={(e) => onChange({ ...value, age: Number(e.target.value) })}
        />
      </label>

      <label className="flex flex-col gap-1">
        Site of onset
        <select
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

      <label className="flex flex-col gap-1">
        Months since onset
        <input
          type="number"
          min={0}
          value={value.monthsSinceOnset}
          onChange={(e) =>
            onChange({ ...value, monthsSinceOnset: Number(e.target.value) })
          }
        />
      </label>

      <label className="flex flex-col gap-1">
        Q3 Swallowing
        <input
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

      <label className="flex flex-col gap-1">
        Q10 Respiratory
        <input
          type="number"
          min={0}
          max={4}
          value={value.alsfrs.q10Respiratory}
          onChange={(e) =>
            onChange({
              ...value,
              alsfrs: {
                ...value.alsfrs,
                q10Respiratory: Number(e.target.value),
              },
            })
          }
        />
      </label>

      <label className="flex flex-col gap-1">
        FVC %
        <input
          type="number"
          min={0}
          max={100}
          value={value.fvcPercent}
          onChange={(e) =>
            onChange({ ...value, fvcPercent: Number(e.target.value) })
          }
        />
      </label>

      <label className="flex flex-col gap-1">
        SVC %
        <input
          type="number"
          min={0}
          max={100}
          value={value.svcPercent}
          onChange={(e) =>
            onChange({ ...value, svcPercent: Number(e.target.value) })
          }
        />
      </label>

      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={value.riluzoleUse}
          onChange={(e) =>
            onChange({ ...value, riluzoleUse: e.target.checked })
          }
        />
        Riluzole use
      </label>
    </div>
  );
}
