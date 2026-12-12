import { LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import type { PredictionResponse } from '../types/patient';
import { useChartColors } from '../hooks/useChartColors';
import StomachIcon from './icons/StomachIcon';
import LungIcon from './icons/LungIcon';

interface RiskCurveChartProps {
  data: PredictionResponse;
}

export default function RiskCurveChart({ data }: RiskCurveChartProps) {
  const colors = useChartColors();
  const chartData = data.timesMonths.map((month, i) => ({
    month,
    gastrostomy: data.cifGastrostomy[i],
    niv: data.cifNiv[i],
  }));

  return (
    <div>
      <LineChart width={500} height={300} data={chartData}>
        <XAxis dataKey="month" label={{ value: 'Months', position: 'insideBottom' }} />
        <YAxis domain={[0, 1]} />
        <Tooltip />
        <Line type="monotone" dataKey="gastrostomy" name="Gastrostomy" stroke={colors.gastrostomy} dot={false} />
        <Line type="monotone" dataKey="niv" name="NIV" stroke={colors.niv} dot={false} />
      </LineChart>
      <div className="flex items-center gap-6 text-sm">
        <span className="flex items-center gap-1.5" style={{ color: colors.gastrostomy }}>
          <StomachIcon size={16} title="Gastrostomy" />
          Gastrostomy
        </span>
        <span className="flex items-center gap-1.5" style={{ color: colors.niv }}>
          <LungIcon size={16} title="NIV" />
          NIV
        </span>
      </div>
    </div>
  );
}