import { LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import type { PredictionResponse } from '../types/patient';
import { useChartColors } from '../hooks/useChartColors';
import StomachIcon from './icons/StomachIcon';
import LungIcon from './icons/LungIcon';

interface RiskCurveChartProps {
  data: PredictionResponse & { eligible: true };
}

export default function RiskCurveChart({ data }: RiskCurveChartProps) {
  const colors = useChartColors();

  if (data.timesMonths.length < 2) {
    return <p className="text-sm text-neutral-400">Not enough follow-up data to draw curves.</p>;
  }

  const chartData = data.timesMonths.map((month, i) => ({
    month,
    gastrostomy: data.cifGastrostomy[i],
    niv: data.cifNiv[i],
    death: data.cifDeath ? data.cifDeath[i] : undefined,
  }));

  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-sm font-medium text-slate-300">
        Probability that each event is the first to occur
      </h3>
      {data.horizonMonths !== null && data.horizonMonths < 24 && (
        <p className="mb-3 text-xs leading-5 text-slate-400">
          Curves shown up to {data.horizonMonths} months (limit of the training follow-up).
        </p>
      )}
      <div className="max-w-full overflow-x-auto">
      <LineChart width={500} height={300} data={chartData}>
        <XAxis dataKey="month" label={{ value: 'Months', position: 'insideBottom' }} />
        <YAxis domain={[0, 1]} tickFormatter={(v: number) => `${Math.round(v * 100)}%`} />
        <Tooltip
          formatter={(value) => `${(Number(value) * 100).toFixed(1)}%`}
          labelFormatter={(month) => `${month} months`}
        />
        <Line
          type="monotone"
          dataKey="gastrostomy"
          name="Nutrition event (gastrostomy marker or ≥10% weight loss)"
          stroke={colors.gastrostomy}
          dot={false}
        />
        <Line
          type="monotone"
          dataKey="niv"
          name="Respiratory event (NIV indication proxy)"
          stroke={colors.niv}
          dot={false}
        />
        {data.cifDeath && (
          <Line
            type="monotone"
            dataKey="death"
            name="Death before either event"
            stroke={colors.death}
            dot={false}
          />
        )}
      </LineChart>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="flex items-center gap-1.5" style={{ color: colors.gastrostomy }}>
          <StomachIcon size={16} title="Nutrition event" />
          Nutrition event
        </span>
        <span className="flex items-center gap-1.5" style={{ color: colors.niv }}>
          <LungIcon size={16} title="Respiratory event" />
          Respiratory event
        </span>
        {data.cifDeath && (
          <span className="flex items-center gap-1.5" style={{ color: colors.death }}>
            Death before either event
          </span>
        )}
      </div>
    </div>
  );
}
