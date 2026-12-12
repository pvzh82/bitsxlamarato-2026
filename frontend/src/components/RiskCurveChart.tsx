import { LineChart, Line, XAxis, YAxis, Legend, Tooltip } from 'recharts';
import type { PredictionResponse } from '../types/patient';
import { useChartColors } from '../hooks/useChartColors';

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
    <LineChart width={500} height={300} data={chartData}>
      <XAxis dataKey="month" label={{ value: 'Months', position: 'insideBottom' }} />
      <YAxis domain={[0, 1]} />
      <Tooltip />
      <Legend />
      <Line type="monotone" dataKey="gastrostomy" name="Gastrostomy" stroke={colors.gastrostomy} />
      <Line type="monotone" dataKey="niv" name="NIV" stroke={colors.niv} />
    </LineChart>
  );
}