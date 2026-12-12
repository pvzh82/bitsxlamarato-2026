import type { PredictionResponse } from '../types/patient';
import { useChartColors } from '../hooks/useChartColors';

interface DriverListProps {
  drivers: PredictionResponse['drivers'];
}

export default function DriverList({ drivers }: DriverListProps) {
  const colors = useChartColors();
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
