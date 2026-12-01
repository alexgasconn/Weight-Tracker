import React, { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { WeightRecord } from '../types';
import { calculatePrediction } from '../utils/predictionUtils';
import { formatNumber } from '../utils/formatUtils';

interface PredictionSectionProps {
  data: WeightRecord[];
}

const modelLabels: Record<string, string> = {
  Ensemble: 'Mitjana dels models',
  'Linear Regression': 'Tendència lineal',
  'Exp Smoothing': 'Suavització exponencial',
  'Moving Avg (7d)': 'Mitjana mòbil',
  TimeForest: 'Conjunt de tendències'
};

const dateLabel = (date: Date) => date.toLocaleDateString('ca-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const signed = (value: number) => `${value > 0 ? '+' : ''}${formatNumber(value)}`;

const PredictionSection: React.FC<PredictionSectionProps> = ({ data }) => {
  const [forecastDays, setForecastDays] = useState(30);
  const [alpha, setAlpha] = useState(0.2);
  const [maWindow, setMaWindow] = useState(7);
  const [forestSize, setForestSize] = useState(30);
  const [selectedModel, setSelectedModel] = useState('Ensemble');
  const prediction = useMemo(
    () => calculatePrediction(data, 90, forecastDays, { alpha, maWindow, forestSize }),
    [data, forecastDays, alpha, maWindow, forestSize]
  );

  useEffect(() => {
    try {
      const stored = localStorage.getItem('preferredPredictionModel');
      if (stored && modelLabels[stored]) setSelectedModel(stored);
    } catch (error) {
      console.warn('No s’ha pogut llegir el model de previsió preferit.', error);
    }
  }, []);

  const selectModel = (model: string) => {
    setSelectedModel(model);
    try {
      localStorage.setItem('preferredPredictionModel', model);
    } catch (error) {
      console.warn('No s’ha pogut desar el model de previsió preferit.', error);
    }
  };

  if (!prediction) {
    return (
      <div className="panel p-8 text-center">
        <h3 className="section-title">Encara no podem calcular una previsió</h3>
        <p className="mt-2 text-sm text-slate-500">Calen almenys 5 registres en el període seleccionat, amb 3 dels últims 90 dies i dates diferents. Amplia el període o afegeix registres.</p>
      </div>
    );
  }

  const { models, points, dailyChange, rSquared } = prediction;
  const selectedPoints = selectedModel === 'Ensemble' ? points : models.find(model => model.name === selectedModel)?.points ?? points;
  const historicalCount = points.filter(point => !point.isFuture).length;
  const lastRecord = data[data.length - 1];
  const projection = selectedPoints[selectedPoints.length - 1];
  const modelEndValues = models.map(model => model.points[model.points.length - 1].predicted);
  const minModel = Math.min(...modelEndValues);
  const maxModel = Math.max(...modelEndValues);
  const chartData = selectedPoints.map((point, index) => ({
    ...point,
    date: point.date.getTime(),
    historical: point.isFuture ? null : point.predicted,
    future: point.isFuture || index === historicalCount - 1 ? point.predicted : null
  }));
  const chartValues = chartData.flatMap(point => point.weight === null ? [point.predicted] : [point.weight, point.predicted]);
  const chartDomain = [Math.floor(Math.min(...chartValues) - 0.5), Math.ceil(Math.max(...chartValues) + 0.5)];
  const checkpoints = [7, 14, 30, 60, 90].filter(day => day <= forecastDays);

  return (
    <div className="space-y-5">
      <section className="panel overflow-hidden">
        <div className="border-b border-purple-100 bg-purple-50/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="eyebrow text-purple-600">Una mirada endavant</p>
              <h3 className="mt-1 text-xl font-bold tracking-tight text-slate-950">Previsió de pes</h3>
              <p className="mt-1 text-sm text-slate-500">Estimacions a partir de {historicalCount} registres dels últims 90 dies del període seleccionat.</p>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold text-slate-500">Horitzó des de l’últim registre</p>
              <div className="segmented-control" aria-label="Horitzó de previsió">
                {[30, 60, 90].map(days => (
                  <button key={days} type="button" aria-pressed={forecastDays === days} onClick={() => setForecastDays(days)} className={forecastDays === days ? 'is-active' : ''}>{days} dies</button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-[250px_1fr]">
          <div className="space-y-3">
            <div className="rounded-xl border border-purple-100 bg-purple-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-purple-700">A {forecastDays} dies · {dateLabel(projection.date)}</p>
              <p className="mt-2 text-3xl font-bold text-purple-800">{formatNumber(projection.predicted)} <span className="text-sm font-medium">kg</span></p>
              <p className="mt-1 text-xs text-purple-700">{signed(projection.predicted - lastRecord.weight)} kg respecte a l’últim registre</p>
              <p className="mt-3 border-t border-purple-200 pt-2 text-xs text-purple-700">{modelLabels[selectedModel]}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              <Metric label="Últim registre" value={`${formatNumber(lastRecord.weight)} kg`} detail={dateLabel(lastRecord.date)} />
              <Metric label="Ritme lineal recent" value={`${signed(dailyChange * 7)} kg/setmana`} detail="Tendència dels registres" />
              <Metric label="Ajust lineal (R²)" value={rSquared === null ? 'No disponible' : `${formatNumber(rSquared * 100)} %`} detail="No és una probabilitat" />
              <Metric label="Models a l’horitzó" value={`${formatNumber(minModel)} – ${formatNumber(maxModel)} kg`} detail="Rang entre models, no de confiança" />
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-slate-900">Evolució i projecció</h4>
                <p className="mt-1 text-xs text-slate-500">Punts: registres · línia contínua: ajust · discontínua: previsió</p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                Model
                <select value={selectedModel} onChange={event => selectModel(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm text-slate-700">
                  <option value="Ensemble">{modelLabels.Ensemble}</option>
                  {models.map(model => <option key={model.name} value={model.name}>{modelLabels[model.name]}</option>)}
                </select>
              </label>
            </div>
            <div className="mt-4 h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" type="number" scale="time" domain={['dataMin', 'dataMax']} tickFormatter={date => new Date(date).toLocaleDateString('ca-ES', { day: '2-digit', month: '2-digit' })} tick={{ fontSize: 11 }} stroke="#94a3b8" minTickGap={30} />
                  <YAxis domain={chartDomain} tick={{ fontSize: 11 }} stroke="#94a3b8" unit=" kg" width={55} />
                  <Tooltip labelFormatter={value => dateLabel(new Date(value))} formatter={(value: number, name: string) => [`${formatNumber(value)} kg`, name]} />
                  <ReferenceLine y={lastRecord.weight} stroke="#cbd5e1" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="historical" name="Ajust" stroke="#7e22ce" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="future" name="Previsió" stroke="#a855f7" strokeWidth={2.5} strokeDasharray="6 4" dot={false} />
                  <Line dataKey="weight" name="Pes registrat" stroke="transparent" dot={{ r: 2.5, fill: '#64748b' }} activeDot={{ r: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel p-5 sm:p-6">
          <h4 className="section-title">Previsions intermèdies</h4>
          <p className="section-subtitle">Segons {modelLabels[selectedModel].toLowerCase()}, des de l’últim registre.</p>
          <div className="mt-4 divide-y divide-slate-100">
            {checkpoints.map(day => {
              const point = selectedPoints[historicalCount + day - 1];
              return (
                <div key={day} className="flex items-center justify-between gap-3 py-3">
                  <div><p className="text-sm font-semibold text-slate-800">En {day} dies</p><p className="text-xs text-slate-400">{dateLabel(point.date)}</p></div>
                  <div className="text-right"><p className="text-sm font-bold text-slate-900">{formatNumber(point.predicted)} kg</p><p className="text-xs text-slate-500">{signed(point.predicted - lastRecord.weight)} kg</p></div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="panel p-5 sm:p-6">
          <h4 className="section-title">Comparativa de models</h4>
          <p className="section-subtitle">Estimacions a {forecastDays} dies. Selecciona un model per veure’n la trajectòria.</p>
          <div className="mt-4 space-y-2">
            {models.map(model => {
              const value = model.points[model.points.length - 1].predicted;
              return (
                <button key={model.name} type="button" onClick={() => selectModel(model.name)} aria-pressed={selectedModel === model.name} className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${selectedModel === model.name ? 'border-purple-300 bg-purple-50' : 'border-slate-100 hover:bg-slate-50'}`}>
                  <span className="text-sm font-semibold text-slate-700">{modelLabels[model.name]}</span>
                  <span className="whitespace-nowrap text-sm font-bold text-slate-900">{formatNumber(value)} kg <span className="ml-1 text-xs font-normal text-slate-500">({signed(value - lastRecord.weight)})</span></span>
                </button>
              );
            })}
          </div>
          <details className="mt-4 text-sm text-slate-600">
            <summary className="cursor-pointer font-semibold">Ajustar els models</summary>
            <div className="mt-3 flex flex-wrap gap-4">
              <label className="flex items-center gap-2">Suavització α <input aria-label="Suavització alfa" type="range" min="0.01" max="1" step="0.01" value={alpha} onChange={event => setAlpha(Number(event.target.value))} /> {alpha.toFixed(2)}</label>
              <label className="flex items-center gap-2">Finestra <input aria-label="Finestra de mitjana mòbil" type="number" min="1" max="30" value={maWindow} onChange={event => setMaWindow(Math.min(30, Math.max(1, Number(event.target.value) || 1)))} className="date-input w-16" /> registres</label>
              <label className="flex items-center gap-2">Mostres <input aria-label="Mostres del conjunt de tendències" type="number" min="1" max="200" value={forestSize} onChange={event => setForestSize(Math.min(200, Math.max(1, Number(event.target.value) || 1)))} className="date-input w-16" /></label>
            </div>
          </details>
        </section>
      </div>
      <p className="px-1 text-xs leading-relaxed text-slate-500">Les previsions són extrapolacions orientatives, no garanties ni consell mèdic. La mitjana combina quatre models; les diferències entre ells no són un interval de confiança. Com més llunyana sigui la data, més incerta pot ser l’estimació.</p>
    </div>
  );
};

const Metric: React.FC<{ label: string; value: string; detail: string }> = ({ label, value, detail }) => (
  <div className="rounded-xl bg-slate-50 px-3 py-3">
    <p className="text-xs font-semibold text-slate-500">{label}</p>
    <p className="mt-1 text-sm font-bold text-slate-800">{value}</p>
    <p className="mt-0.5 text-xs text-slate-400">{detail}</p>
  </div>
);

export default PredictionSection;
