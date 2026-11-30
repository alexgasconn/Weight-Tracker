import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { WeightRecord } from '../types';
import { calculateChangeHistogram, ChangeBin } from '../utils/statsUtils';
import { formatNumber } from '../utils/formatUtils';

interface ChangeHistogramProps {
  data: WeightRecord[];
}

const BIN_SIZES = [0.1, 0.25, 0.5];

const ChangeHistogram: React.FC<ChangeHistogramProps> = ({ data }) => {
  const [binSize, setBinSize] = useState(0.25);
  const histogram = useMemo(() => calculateChangeHistogram(data, binSize), [data, binSize]);
  const bins = useMemo(
    () => histogram.bins.map(bin => ({ ...bin, label: formatNumber(bin.center) })),
    [histogram]
  );

  return (
    <section className="panel p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="section-title">Fluctuació diària</h3>
          <p className="section-subtitle">Quants dies el pes canvia en cada interval respecte al dia anterior.</p>
        </div>
        <div className="segmented-control self-start" aria-label="Amplada de l'interval">
          {BIN_SIZES.map(size => (
            <button key={size} className={binSize === size ? 'is-active' : ''} onClick={() => setBinSize(size)}>
              {formatNumber(size)} kg
            </button>
          ))}
        </div>
      </div>

      {histogram.total < 5 ? (
        <p className="mt-6 text-sm text-slate-400">Calen almenys cinc parelles de dies consecutius amb registre.</p>
      ) : (
        <>
          <p className="mt-4 text-sm text-slate-600">
            Mediana <strong>{histogram.median > 0 ? '+' : ''}{formatNumber(histogram.median)} kg</strong> ·{' '}
            <strong>{Math.round(histogram.riseShare * 100)}%</strong> dels dies pugen · {histogram.total} comparacions
          </p>
          <div className="mt-3 h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={bins} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap={1}>
                <CartesianGrid strokeDasharray="3 4" vertical={false} stroke="#e8edf4" />
                <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={18} />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} allowDecimals={false} width={40} />
                <Tooltip content={<BinTooltip />} cursor={{ fill: '#f1f5f9' }} />
                <Bar dataKey="count" isAnimationActive={false} radius={[2, 2, 0, 0]}>
                  {bins.map(bin => (
                    <Cell key={bin.from} fill={bin.center < 0 ? '#10b981' : '#f43f5e'} fillOpacity={bin.count === 0 ? 0 : 0.85} />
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

const BinTooltip: React.FC<{ active?: boolean; payload?: { payload: ChangeBin }[] }> = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const bin = payload[0].payload;
  return (
    <div className="rounded-xl border border-slate-100 bg-white p-3 text-sm shadow-xl">
      <p className="font-semibold text-slate-700">{formatNumber(bin.from)} a {formatNumber(bin.to)} kg</p>
      <p className="text-slate-500"><strong className="text-slate-800">{bin.count}</strong> dies</p>
    </div>
  );
};

export default React.memo(ChangeHistogram);
