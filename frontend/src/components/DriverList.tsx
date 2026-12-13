import { useChartColors } from '../hooks/useChartColors';
import { useLanguage } from '../context/LanguageContext';

interface DriverListProps {
  drivers: { feature: string; contribution: number }[];
  driversAvailable: boolean;
}

export default function DriverList({ drivers, driversAvailable }: DriverListProps) {
  const colors = useChartColors();
  const { t } = useLanguage();

  if (!driversAvailable || drivers.length === 0) {
    return (
      <p className="text-sm leading-6 text-[var(--color-text-muted)]">
        {t('driverBreakdownUnavailable')}
      </p>
    );
  }

  const maxAbs = Math.max(...drivers.map((d) => Math.abs(d.contribution)));

  return (
    <ul className="flex flex-col gap-3">
      {drivers.map((d) => (
        <li key={d.feature} className="grid gap-2 sm:grid-cols-[minmax(120px,0.7fr)_minmax(0,1fr)] sm:items-center">
          <span className="text-sm text-[var(--color-text-dim)]">{d.feature}</span>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--color-overlay-strong)]">
            <div
              className="h-full rounded-full"
              style={{
                width: `${(Math.abs(d.contribution) / maxAbs) * 100}%`,
                backgroundColor:
                  d.contribution > 0 ? colors.gastrostomy : colors.niv,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
