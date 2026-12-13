import type { FocusEvent } from 'react';
import type { PatientDraft } from '../types/patient';
import InfoIcon from './icons/InfoIcon';
import { useLanguage } from '../context/LanguageContext';

interface PatientFormProps {
  value: PatientDraft;
  onChange: (next: PatientDraft) => void;
}

const rowClass =
  'flex items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-raised)] px-3 py-2 text-sm text-[var(--color-text-base)]';

const controlClass =
  'min-w-0 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-sunken)] px-2.5 py-1.5 text-sm text-[var(--color-text-base)] outline-none focus:border-emerald-400/50 focus:ring-2 focus:ring-emerald-400/20';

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
  const { t } = useLanguage();
  const pulmonaryMissing = value.fvcPercent === null && value.svcPercent === null;

  return (
    <div className="flex flex-col gap-2">
      <label className={rowClass}>
        <span>{t('fieldName')}</span>
        <input
          className={`${controlClass} w-28`}
          type="text"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      </label>

      <label className={rowClass}>
        <span>{t('fieldAge')}</span>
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
        <span>{t('fieldSex')}</span>
        <select
          className={`${controlClass} w-28`}
          value={value.sexMale ? 'male' : 'female'}
          onChange={(e) => onChange({ ...value, sexMale: e.target.value === 'male' })}
        >
          <option value="female">{t('female')}</option>
          <option value="male">{t('male')}</option>
        </select>
      </label>

      <label className={rowClass}>
        <span>{t('fieldSiteOfOnset')}</span>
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
          <option value="bulbar">{t('bulbar')}</option>
          <option value="limb">{t('limb')}</option>
          <option value="bulbar_and_limb">{t('bulbarAndLimb')}</option>
        </select>
      </label>

      <label className={rowClass}>
        <span>{t('fieldMonthsSinceOnset')}</span>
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
          {t('q1Speech')}
          <InfoIcon size={14} title={t('q1SpeechInfo')} />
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
          {t('q2Salivation')}
          <InfoIcon size={14} title={t('q2SalivationInfo')} />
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
          {t('q3Swallowing')}
          <InfoIcon size={14} title={t('q3SwallowingInfo')} />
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
          {t('r1Dyspnea')}
          <InfoIcon size={14} title={t('r1DyspneaInfo')} />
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
              className="size-4 accent-emerald-600"
              type="checkbox"
              checked={value.alsfrs.r1Dyspnea === null}
              onChange={(e) =>
                onChange({
                  ...value,
                  alsfrs: { ...value.alsfrs, r1Dyspnea: e.target.checked ? null : 0 },
                })
              }
            />
            {t('unknown')}
          </label>
        </span>
      </label>

      <label className={rowClass}>
        <span className="flex items-center gap-1.5">
          {t('r2Orthopnea')}
          <InfoIcon size={14} title={t('r2OrthopneaInfo')} />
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
              className="size-4 accent-emerald-600"
              type="checkbox"
              checked={value.alsfrs.r2Orthopnea === null}
              onChange={(e) =>
                onChange({
                  ...value,
                  alsfrs: { ...value.alsfrs, r2Orthopnea: e.target.checked ? null : 0 },
                })
              }
            />
            {t('unknown')}
          </label>
        </span>
      </label>

      <label className={rowClass}>
        <span>{t('weightKg')}</span>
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
              className="size-4 accent-emerald-600"
              type="checkbox"
              checked={value.baseWeightKg === null}
              onChange={(e) =>
                onChange({ ...value, baseWeightKg: e.target.checked ? null : 20 })
              }
            />
            {t('unknown')}
          </label>
        </span>
      </label>

      <label className={rowClass}>
        <span>{t('fvcPercent')}</span>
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
        <span>{t('svcPercent')}</span>
        <NumberField
          className={`${controlClass} w-20 text-right`}
          min={0}
          max={160}
          placeholder="—"
          value={value.svcPercent}
          onChangeValue={(svcPercent) => onChange({ ...value, svcPercent })}
        />
      </label>
      <p className="text-xs text-[var(--color-text-muted)]">
        {t('fvcSvcHint')}
        {pulmonaryMissing && (
          <span className="ml-1 text-amber-500">{t('fvcSvcRequired')}</span>
        )}
      </p>

      <label className={rowClass}>
        <span>{t('riluzoleUse')}</span>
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
