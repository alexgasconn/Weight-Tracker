import React, { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { WeightRecord } from '../types';
import { calculateWeeklyChanges, WeeklyChange } from '../utils/statsUtils';
import { formatNumber } from '../utils/formatUtils';

interface WeeklyChangeChartProps {
  data: WeightRecord[];
}

const WeeklyChangeChart: React.FC<WeeklyChangeChartProps> = ({ data }) => {
  const weeks = useMemo(() => calculateWeeklyChanges(data), [data]);

  const summary = useMemo(() => {
    if (weeks.length === 0) return null;
    const down = weeks.filter(week => week.change < 0).length;
    const best = weeks.reduce((a, b) => (b.change < a.change ? b : a));
    const worst = weeks.reduce((a, b) => (b.change > a.change ? b : a));
    return { down, up: weeks.length - down, best, worst };
  }, [weeks]);

  return (
    <section className="panel p-5 sm:p-6">
      <h3 className="section-title">Canvi setmanal</h3>
      <p className="section-subtitle">Diferència de la mitjana de cada setmana respecte a l'anterior. Verd: baixa; vermell: puja.</p>

      {!summary ? (
        <p className="mt-6 text-sm text-slate-400">Calen almenys dues setmanes consecutives amb registres.</p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Metric label="Setmanes baixant" value={`${summary.down} de ${weeks.length}`} tone="positive" />
            <Metric label="Millor setmana" value={`${formatNumber(summary.best.change)} kg`} detail={summary.best.label} tone="positive" />
            <Metric label="Pitjor setmana" value={`+${formatNumber(summary.worst.change)} kg`} detail={summary.worst.label} tone="negative" />
          </div>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={weeks} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e8edf4" />
                <XAxis
                  dataKey="startDate"
                  tickFormatter={value => new Date(value).toLocaleDateString('ca-ES', { day: '2-digit', month: 'short' })}
                  stroke="#94a3b8"
                  tick={{ fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} width={48} tickFormatter={value => value.toLocaleString('ca-ES', { maximumFractionDigits: 1 })} />
                <ReferenceLine y={0} stroke="#64748b" />
                <Tooltip content={<WeekTooltip />} cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="change" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                  {weeks.map(week => (
                    <Cell key={week.key} fill={week.change <= 0 ? '#10b981' : '#f43f5e'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
};

const WeekTooltip: React.FC<{ active?: boolean; payload?: { payload: WeeklyChange }[] }> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const week = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3 text-sm shadow-xl">
      <p className="mb-1 font-semibold text-slate-700">{week.label}</p>
      <p className="text-slate-500">Mitjana: <strong className="text-slate-800">{formatNumber(week.average)} kg</strong></p>
      <p className={week.change <= 0 ? 'text-emerald-600' : 'text-rose-600'}>
        Canvi: <strong>{week.change > 0 ? '+' : ''}{formatNumber(week.change)} kg</strong>
      </p>
    </div>
  );
};

const Metric: React.FC<{ label: string; value: string; detail?: string; tone: 'positive' | 'negative' }> = ({ label, value, detail, tone }) => (
  <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-4 py-3">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
    <p className={`mt-1 text-lg font-bold ${tone === 'positive' ? 'text-emerald-700' : 'text-rose-700'}`}>{value}</p>
    {detail && <p className="text-xs text-slate-500">{detail}</p>}
  </div>
);

export default React.memo(WeeklyChangeChart);
