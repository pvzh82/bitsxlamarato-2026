import { useChartColors } from '../hooks/useChartColors';

interface DriverListProps {
  drivers: { feature: string; contribution: number }[];
  driversAvailable: boolean;
}

export default function DriverList({ drivers, driversAvailable }: DriverListProps) {
  const colors = useChartColors();

  if (!driversAvailable || drivers.length === 0) {
    return <p className="text-sm text-neutral-400">Driver breakdown is not available for this model.</p>;
  }

  const maxAbs = Math.max(...drivers.map((d) => Math.abs(d.contribution)));

  return (
    <ul className="flex flex-col gap-2">
      {drivers.map((d) => (
        <li key={d.feature} className="flex items-center gap-2">
          <span className="w-32">{d.feature}</span>
          <div
            style={{
              width: `${(Math.abs(d.contribution) / maxAbs) * 100}%`,
              backgroundColor:
                d.contribution > 0 ? colors.gastrostomy : colors.niv,
              height: '8px',
            }}
          />
        </li>
      ))}
    </ul>
  );
}
