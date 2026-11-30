import React, { useMemo, useState } from 'react';
import { WeightRecord } from '../types';
import { calculateWeekdayStats } from '../utils/statsUtils';
import { formatNumber } from '../utils/formatUtils';

interface WeekdayAnalysisProps {
  data: WeightRecord[];
}

const WIDTH = 840;
const HEIGHT = 320;
const MARGIN = { top: 20, right: 24, bottom: 44, left: 56 };

const WeekdayAnalysis: React.FC<WeekdayAnalysisProps> = ({ data }) => {
  const [metric, setMetric] = useState<'change' | 'weight'>('change');
  const stats = useMemo(() => calculateWeekdayStats(data, metric), [data, metric]);
  const availableStats = stats.filter(day => day.count > 0);

  const { min, max } = useMemo(() => {
    if (availableStats.length === 0) return { min: 0, max: 1 };
    const values = availableStats.flatMap(day => [day.min, day.max]);
    let low = Math.min(...values);
    let high = Math.max(...values);
    if (metric === 'change') {
      const extent = Math.max(Math.abs(low), Math.abs(high), 0.25);
      low = -extent;
      high = extent;
    }
    const padding = Math.max((high - low) * 0.12, metric === 'change' ? 0.05 : 0.2);
    return { min: low - padding, max: high + padding };
  }, [availableStats, metric]);

  if (data.length < 3 || availableStats.length === 0) {
    return (
      <section className="panel p-6">
        <h3 className="section-title">Patró setmanal</h3>
        <p className="mt-2 text-sm text-slate-500">Calen registres de dies consecutius per analitzar el patró per dia de la setmana.</p>
      </section>
    );
  }

  const plotWidth = WIDTH - MARGIN.left - MARGIN.right;
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const y = (value: number) => MARGIN.top + ((max - value) / (max - min)) * plotHeight;
  const x = (index: number) => MARGIN.left + ((index + 0.5) / 7) * plotWidth;
  const ticks = Array.from({ length: 5 }, (_, index) => min + ((max - min) * index) / 4);
  const ranked = [...availableStats].sort((a, b) => b.average - a.average);
  const strongestGain = ranked[0];
  const strongestLoss = ranked[ranked.length - 1];
  const spanDays = Math.max(1, Math.round((data[data.length - 1].date.getTime() - data[0].date.getTime()) / 86400000) + 1);
  const coverage = Math.min(100, Math.round((data.length / spanDays) * 100));

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <h3 className="section-title">Patró segons el dia de la setmana</h3>
          <p className="section-subtitle">Distribució del canvi respecte al dia anterior (només dies consecutius).</p>
        </div>
        <div className="segmented-control self-start" aria-label="Mètrica del patró setmanal">
          <button className={metric === 'change' ? 'is-active' : ''} onClick={() => setMetric('change')}>Canvi diari</button>
          <button className={metric === 'weight' ? 'is-active' : ''} onClick={() => setMetric('weight')}>Pes</button>
        </div>
      </div>

      <div className="grid gap-3 border-b border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-3 sm:px-6">
        <Insight
          label={metric === 'change' ? 'Major pujada mitjana' : 'Dia més alt'}
          value={strongestGain.label}
          detail={`${strongestGain.average > 0 && metric === 'change' ? '+' : ''}${formatNumber(strongestGain.average)} kg`}
          tone="negative"
        />
        <Insight
          label={metric === 'change' ? 'Major baixada mitjana' : 'Dia més baix'}
          value={strongestLoss.label}
          detail={`${strongestLoss.average > 0 && metric === 'change' ? '+' : ''}${formatNumber(strongestLoss.average)} kg`}
          tone="positive"
        />
        <Insight
          label={metric === 'change' ? 'Parelles de dies consecutius' : 'Registres analitzats'}
          value={String(availableStats.reduce((total, day) => total + day.count, 0))}
          detail={`${coverage}% dels dies del període tenen registre`}
          tone="neutral"
        />
      </div>

      <div className="overflow-x-auto px-2 pb-2 pt-4 sm:px-4">
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="min-w-[680px] w-full"
          role="img"
          aria-label={`Diagrama de caixa del ${metric === 'change' ? 'canvi de pes' : 'pes'} per dia de la setmana`}
        >
          {ticks.map((tick, index) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={WIDTH - MARGIN.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke={metric === 'change' && Math.abs(tick) < 0.001 ? '#64748b' : '#e2e8f0'}
                strokeDasharray={metric === 'change' && index === 2 ? '5 5' : undefined}
              />
              <text x={MARGIN.left - 10} y={y(tick) + 4} textAnchor="end" className="fill-slate-400 text-[11px]">
                {formatNumber(tick)}
              </text>
            </g>
          ))}

          {stats.map((day, index) => {
            if (day.count === 0) return null;
            const center = x(index);
            const boxWidth = 52;
            const q1 = y(day.q1);
            const q3 = y(day.q3);
            const median = y(day.median);
            const average = y(day.average);
            const isGain = metric === 'change' && day.average > 0.05;
            const isLoss = metric === 'change' && day.average < -0.05;
            const fill = isGain ? '#fee2e2' : isLoss ? '#d1fae5' : '#ede9fe';
            const stroke = isGain ? '#e11d48' : isLoss ? '#059669' : '#7c3aed';
            return (
              <g key={day.day}>
                <title>{`${day.label}: mediana ${formatNumber(day.median)} kg, Q1 ${formatNumber(day.q1)}, Q3 ${formatNumber(day.q3)}, ${day.count} registres`}</title>
                <line x1={center} x2={center} y1={y(day.min)} y2={y(day.max)} stroke={stroke} strokeWidth="1.5" />
                <line x1={center - 14} x2={center + 14} y1={y(day.min)} y2={y(day.min)} stroke={stroke} strokeWidth="1.5" />
                <line x1={center - 14} x2={center + 14} y1={y(day.max)} y2={y(day.max)} stroke={stroke} strokeWidth="1.5" />
                <rect
                  x={center - boxWidth / 2}
                  y={q3}
                  width={boxWidth}
                  height={Math.max(2, q1 - q3)}
                  rx="7"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth="1.5"
                />
                <line x1={center - boxWidth / 2} x2={center + boxWidth / 2} y1={median} y2={median} stroke={stroke} strokeWidth="2.5" />
                <circle cx={center} cy={average} r="3.5" fill={stroke} stroke="#fff" strokeWidth="2" />
                <text x={center} y={HEIGHT - MARGIN.bottom + 22} textAnchor="middle" className="fill-slate-600 text-[12px] font-semibold">
                  {day.shortLabel}
                </text>
                <text x={center} y={HEIGHT - MARGIN.bottom + 38} textAnchor="middle" className="fill-slate-400 text-[10px]">
                  n={day.count}
                </text>
              </g>
            );
          })}
          <text x={15} y={MARGIN.top + plotHeight / 2} transform={`rotate(-90 15 ${MARGIN.top + plotHeight / 2})`} textAnchor="middle" className="fill-slate-400 text-[11px]">
            {metric === 'change' ? 'Canvi (kg)' : 'Pes (kg)'}
          </text>
        </svg>
      </div>
      <p className="px-5 pb-5 text-xs text-slate-400 sm:px-6">
        La caixa mostra el 50% central dels registres; la línia és la mediana, el punt és la mitjana i les barres indiquen mínim i màxim.
      </p>
    </section>
  );
};

const Insight: React.FC<{ label: string; value: string; detail: string; tone: 'positive' | 'negative' | 'neutral' }> = ({
  label,
  value,
  detail,
  tone
}) => {
  const color = tone === 'positive' ? 'text-emerald-700' : tone === 'negative' ? 'text-rose-700' : 'text-slate-700';
  return (
    <div className="rounded-xl border border-slate-100 bg-white px-4 py-3">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-lg font-bold ${color}`}>{value}</p>
      <p className="text-xs text-slate-500">{detail}</p>
    </div>
  );
};

export default React.memo(WeekdayAnalysis);
