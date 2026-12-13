import { useState } from 'react';
import {
  AreaChart,
  Area,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts';
import type { PredictionResponse } from '../types/patient';
import { useChartColors } from '../hooks/useChartColors';
import { EVENT_THRESHOLD } from '../lib/alerts';
import StomachIcon from './icons/StomachIcon';
import LungIcon from './icons/LungIcon';

interface RiskCurveChartProps {
  data: PredictionResponse & { eligible: true };
}

type Series = 'gastrostomy' | 'niv' | 'death';

export default function RiskCurveChart({ data }: RiskCurveChartProps) {
  const colors = useChartColors();
  const [hidden, setHidden] = useState<Record<Series, boolean>>({
    gastrostomy: false,
    niv: false,
    death: false,
  });

  const toggle = (series: Series) =>
    setHidden((prev) => ({ ...prev, [series]: !prev[series] }));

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
      <ResponsiveContainer width="100%" height={340}>
        <AreaChart data={chartData} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
          <defs>
            <linearGradient id="fillGastrostomy" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.gastrostomy} stopOpacity={0.35} />
              <stop offset="95%" stopColor={colors.gastrostomy} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="fillNiv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.niv} stopOpacity={0.35} />
              <stop offset="95%" stopColor={colors.niv} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="fillDeath" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={colors.death} stopOpacity={0.25} />
              <stop offset="95%" stopColor={colors.death} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" vertical={false} />
          <XAxis
            dataKey="month"
            label={{ value: 'Months', position: 'insideBottom', offset: -6, fill: '#94a3b8' }}
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 1]}
            tickFormatter={(v: number) => `${Math.round(v * 100)}%`}
            tick={{ fill: '#94a3b8', fontSize: 12 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
            tickLine={false}
          />
          <ReferenceLine
            y={EVENT_THRESHOLD}
            stroke="#fbbf24"
            strokeDasharray="4 4"
            label={{
              value: 'Attention-alert threshold',
              position: 'insideTopRight',
              fill: '#fbbf24',
              fontSize: 11,
            }}
          />
          <Tooltip
            formatter={(value) => `${(Number(value) * 100).toFixed(1)}%`}
            labelFormatter={(month) => `${month} months`}
            contentStyle={{
              backgroundColor: '#121c29',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: 12,
              color: '#e2e8f0',
            }}
            labelStyle={{ color: '#e2e8f0' }}
          />
          <Area
            type="monotone"
            dataKey="gastrostomy"
            name="Nutrition event (gastrostomy marker or ≥10% weight loss)"
            stroke={colors.gastrostomy}
            strokeWidth={2}
            fill="url(#fillGastrostomy)"
            dot={false}
            hide={hidden.gastrostomy}
          />
          <Area
            type="monotone"
            dataKey="niv"
            name="Respiratory event (NIV indication proxy)"
            stroke={colors.niv}
            strokeWidth={2}
            fill="url(#fillNiv)"
            dot={false}
            hide={hidden.niv}
          />
          {data.cifDeath && (
            <Area
              type="monotone"
              dataKey="death"
              name="Death before either event"
              stroke={colors.death}
              strokeWidth={2}
              fill="url(#fillDeath)"
              dot={false}
              hide={hidden.death}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <button
          type="button"
          onClick={() => toggle('gastrostomy')}
          className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-white/5"
          style={{ color: colors.gastrostomy, opacity: hidden.gastrostomy ? 0.4 : 1 }}
        >
          <StomachIcon size={16} title="Nutrition event" />
          Nutrition event
        </button>
        <button
          type="button"
          onClick={() => toggle('niv')}
          className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-white/5"
          style={{ color: colors.niv, opacity: hidden.niv ? 0.4 : 1 }}
        >
          <LungIcon size={16} title="Respiratory event" />
          Respiratory event
        </button>
        {data.cifDeath && (
          <button
            type="button"
            onClick={() => toggle('death')}
            className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition hover:bg-white/5"
            style={{ color: colors.death, opacity: hidden.death ? 0.4 : 1 }}
          >
            Death before either event
          </button>
        )}
        <span className="ml-auto text-xs text-slate-500">Click a series to hide/show it</span>
      </div>
    </div>
  );
}
