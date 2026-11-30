import React, { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { WeightRecord } from '../types';
import { calculateMovingAverage } from '../utils/statsUtils';
import { formatNumber } from '../utils/formatUtils';

interface WeightChartProps {
  data: WeightRecord[];
}

type SmoothingLevel = 3 | 7 | 14 | 30;
const MAX_CHART_POINTS = 720;

const WeightChart: React.FC<WeightChartProps> = ({ data }) => {
  const [window, setWindow] = useState<SmoothingLevel>(7);
  const [showRaw, setShowRaw] = useState(true);

  const chartData = useMemo(() => {
    const smoothed = calculateMovingAverage(data, window);
    if (smoothed.length <= MAX_CHART_POINTS) return smoothed;

    const stride = Math.ceil(smoothed.length / MAX_CHART_POINTS);
    return smoothed.filter((_, index) => index % stride === 0 || index === smoothed.length - 1);
  }, [data, window]);

  if (chartData.length === 0) {
    return <div className="flex h-64 items-center justify-center text-sm text-slate-400">No hi ha dades per a aquest període.</div>;
  }

  const values = chartData.flatMap(point => [point.weight, point.movingAverage]);
  const minWeight = Math.min(...values);
  const maxWeight = Math.max(...values);
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const domainMin = Math.floor(minWeight - Math.max(0.4, (maxWeight - minWeight) * 0.08));
  const domainMax = Math.ceil(maxWeight + Math.max(0.4, (maxWeight - minWeight) * 0.08));

  return (
    <div className="w-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">Mitjana mòbil</span>
          <div className="segmented-control">
            {[3, 7, 14, 30].map(value => (
              <button
                key={value}
                className={window === value ? 'is-active' : ''}
                onClick={() => setWindow(value as SmoothingLevel)}
              >
                {value}d
              </button>
            ))}
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
          <input type="checkbox" checked={showRaw} onChange={event => setShowRaw(event.target.checked)} className="accent-blue-600" />
          Mostrar registres
        </label>
      </div>

      <div className="h-[340px] w-full sm:h-[390px]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 8, right: 14, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.2} />
                <stop offset="100%" stopColor="#60a5fa" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e8edf4" />
            <XAxis
              dataKey="date"
              tickFormatter={value => new Date(value).toLocaleDateString('ca-ES', { day: '2-digit', month: 'short' })}
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              minTickGap={42}
            />
            <YAxis
              domain={[domainMin, domainMax]}
              stroke="#94a3b8"
              tick={{ fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={48}
              tickFormatter={value => `${value} kg`}
            />
            <Tooltip content={<ChartTooltip window={window} />} cursor={{ stroke: '#94a3b8', strokeDasharray: '3 3' }} />
            <ReferenceLine
              y={average}
              stroke="#cbd5e1"
              strokeDasharray="4 4"
              label={{ value: 'Mitjana visualitzada', position: 'insideTopRight', fill: '#94a3b8', fontSize: 10 }}
            />
            {showRaw && (
              <Area
                type="monotone"
                dataKey="weight"
                name="Pes registrat"
                stroke="#60a5fa"
                strokeWidth={1.5}
                fill="url(#weightArea)"
                dot={false}
                activeDot={{ r: 4, strokeWidth: 2 }}
                isAnimationActive={false}
              />
            )}
            <Line
              type="monotone"
              dataKey="movingAverage"
              name={`Mitjana mòbil (${window} dies)`}
              stroke="#4f46e5"
              strokeWidth={2.75}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2 }}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      {data.length > chartData.length && (
        <p className="mt-1 text-right text-[11px] text-slate-400">
          Visualització optimitzada: {chartData.length} de {data.length} punts.
        </p>
      )}
    </div>
  );
};

const ChartTooltip: React.FC<{ active?: boolean; payload?: any[]; label?: Date; window: number }> = ({ active, payload, label, window }) => {
  if (!active || !payload?.length || !label) return null;
  const point = payload[0].payload as WeightRecord & { movingAverage: number };
  return (
    <div className="rounded-xl border border-slate-100 bg-white/95 p-3 text-sm shadow-xl backdrop-blur">
      <p className="mb-2 font-semibold text-slate-700">
        {new Date(label).toLocaleDateString('ca-ES', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
      <p className="text-slate-500">Pes: <strong className="text-slate-800">{formatNumber(point.weight)} kg</strong></p>
      <p className="text-indigo-600">Mitjana {window}d: <strong>{formatNumber(point.movingAverage)} kg</strong></p>
    </div>
  );
};

export default React.memo(WeightChart);
