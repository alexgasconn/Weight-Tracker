import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { addWeightRecord, deleteWeightRecord, fetchWeightData, getDemoData } from './services/dataService';
import { TimeRange, WeightRecord } from './types';
import StatsCard from './components/StatsCard';
import WeightChart from './components/WeightChart';
import BmiSection from './components/BmiSection';
import AddWeightModal from './components/AddWeightModal';
import ConfirmModal from './components/ConfirmModal';
import { calculateSummaryStats, filterRecordsByRange } from './utils/statsUtils';
import { downloadWeightCsv } from './utils/exportUtils';
import { formatNumber } from './utils/formatUtils';

const AdvancedAnalytics = lazy(() => import('./components/AdvancedAnalytics'));
const PredictionSection = lazy(() => import('./components/PredictionSection'));
const AggregatedStats = lazy(() => import('./components/AggregatedStats'));
const Calendar = lazy(() => import('./components/Calendar'));

type ActiveTab = 'summary' | 'analysis' | 'history' | 'prediction';

const rangeOptions: { label: string; value: TimeRange }[] = [
  { label: '2 setmanes', value: TimeRange.WEEK2 },
  { label: '1 mes', value: TimeRange.MONTH1 },
  { label: '3 mesos', value: TimeRange.MONTH3 },
  { label: '6 mesos', value: TimeRange.MONTH6 },
  { label: '1 any', value: TimeRange.YEAR1 },
  { label: '2 anys', value: TimeRange.YEAR2 },
  { label: 'Tot', value: TimeRange.ALL },
  { label: 'Personalitzat', value: TimeRange.CUSTOM }
];

const tabOptions: { id: ActiveTab; label: string }[] = [
  { id: 'summary', label: 'Resum' },
  { id: 'analysis', label: 'Anàlisi' },
  { id: 'history', label: 'Historial' },
  { id: 'prediction', label: 'Previsió' }
];

function App() {
  const [data, setData] = useState<WeightRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [usingDemoData, setUsingDemoData] = useState(false);
  const [timeRange, setTimeRange] = useState(TimeRange.YEAR1);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [activeTab, setActiveTab] = useState<ActiveTab>('summary');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [recordToDelete, setRecordToDelete] = useState<Date | null>(null);

  useEffect(() => {
    void loadData();
    const params = new URLSearchParams(window.location.search);
    const requestedTab = params.get('tab');
    if (requestedTab === 'charts' || requestedTab === 'analysis') setActiveTab('analysis');
    if (requestedTab === 'history' || requestedTab === 'table') setActiveTab('history');
    if (requestedTab === 'prediction') setActiveTab('prediction');
    if (params.get('action') === 'add' || (window as Window & { __openAddModal?: boolean }).__openAddModal) {
      setIsModalOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const loadData = async (forceRefresh = false) => {
    setSyncing(forceRefresh);
    if (!forceRefresh) setLoading(true);
    setError(null);
    try {
      const records = await fetchWeightData(forceRefresh);
      if (records.length === 0) throw new Error('No hi ha dades disponibles.');
      setData(records);
      setUsingDemoData(false);
      setCustomStart(previous => previous || toInputDate(records[0].date));
      setCustomEnd(previous => previous || toInputDate(records[records.length - 1].date));
      if (forceRefresh) setNotice('Dades sincronitzades.');
    } catch (cause) {
      console.error(cause);
      if (data.length === 0) {
        const demo = getDemoData();
        setData(demo);
        setUsingDemoData(true);
        setCustomStart(toInputDate(demo[0].date));
        setCustomEnd(toInputDate(demo[demo.length - 1].date));
        setError('No s’ha pogut connectar amb el full de càlcul. Es mostren dades de demostració.');
      } else {
        setError('No s’ha pogut sincronitzar. Continuen disponibles les dades guardades al dispositiu.');
      }
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  const handleSaveRecord = async (weight: number, date: Date) => {
    try {
      const updated = await addWeightRecord(weight, date, data);
      setData(updated);
      setUsingDemoData(false);
      setError(null);
      setNotice('Registre desat al dispositiu.');
    } catch (cause) {
      console.error('Error desant el registre:', cause);
      throw cause;
    }
  };

  const confirmDelete = async () => {
    if (!recordToDelete) return;
    try {
      const updated = await deleteWeightRecord(recordToDelete, data);
      setData(updated);
      setNotice('Registre eliminat.');
    } catch (cause) {
      console.error('Error eliminant el registre:', cause);
      setError("No s'ha pogut eliminar el registre.");
    } finally {
      setRecordToDelete(null);
    }
  };

  const filteredData = useMemo(
    () => filterRecordsByRange(data, timeRange, customStart, customEnd),
    [data, timeRange, customStart, customEnd]
  );
  const stats = useMemo(() => calculateSummaryStats(filteredData), [filteredData]);
  const selectedRangeLabel = rangeOptions.find(option => option.value === timeRange)?.label ?? 'Període';

  const selectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exportCsv = () => {
    downloadWeightCsv(filteredData, `seguiment-pes-${new Date().toISOString().slice(0, 10)}.csv`);
    setNotice(`${filteredData.length} registres exportats en CSV.`);
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 text-slate-800 sm:pb-10">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm"><ScaleIcon /></div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-950 sm:text-lg">Seguiment de pes</h1>
              <p className="hidden text-[11px] text-slate-400 sm:block">Espai personal de salut i tendències</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {usingDemoData && <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-amber-700">Demo</span>}
            <button
              onClick={() => void loadData(true)}
              disabled={syncing}
              className="icon-button"
              aria-label="Sincronitzar dades"
              title="Sincronitzar dades"
            >
              <RefreshIcon spinning={syncing} />
            </button>
            <button
              onClick={exportCsv}
              disabled={filteredData.length === 0}
              className="secondary-button hidden sm:inline-flex"
              title={`Exportar ${filteredData.length} registres`}
            >
              <DownloadIcon /> Exportar CSV
            </button>
            <button onClick={() => setIsModalOpen(true)} className="primary-button hidden sm:inline-flex">
              <PlusIcon /> Afegir registre
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        {error && (
          <div role="alert" className="mb-5 flex items-start justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <span>{error}</span>
            <button onClick={() => void loadData(true)} className="shrink-0 font-semibold underline underline-offset-2">Reintentar</button>
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="eyebrow">El teu progrés</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {tabOptions.find(tab => tab.id === activeTab)?.label}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {filteredData.length} registres · {selectedRangeLabel.toLowerCase()}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-500">
              Període
              <select
                value={timeRange}
                onChange={event => setTimeRange(event.target.value as TimeRange)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
              >
                {rangeOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            {timeRange === TimeRange.CUSTOM && (
              <div className="flex items-center gap-2">
                <input aria-label="Data inicial" type="date" value={customStart} onChange={event => setCustomStart(event.target.value)} max={customEnd || undefined} className="date-input" />
                <span className="text-slate-300">—</span>
                <input aria-label="Data final" type="date" value={customEnd} onChange={event => setCustomEnd(event.target.value)} min={customStart || undefined} className="date-input" />
              </div>
            )}
            <button onClick={exportCsv} disabled={filteredData.length === 0} className="secondary-button sm:hidden">
              <DownloadIcon /> CSV
            </button>
          </div>
        </div>

        <nav className="mb-6 hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm sm:grid sm:grid-cols-4" aria-label="Seccions">
          {tabOptions.map(tab => (
            <button
              key={tab.id}
              onClick={() => selectTab(tab.id)}
              className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${activeTab === tab.id ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'}`}
            >
              <span className="h-4 w-4"><TabIcon tab={tab.id} /></span>{tab.label}
            </button>
          ))}
        </nav>

        {loading ? (
          <LoadingView />
        ) : !stats ? (
          <div className="panel flex min-h-72 flex-col items-center justify-center p-8 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><ChartIcon /></div>
            <h3 className="font-bold text-slate-800">No hi ha registres en aquest període</h3>
            <p className="mt-1 max-w-sm text-sm text-slate-500">Prova un rang més ampli o afegeix un nou registre.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
            >
              {activeTab === 'summary' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    <StatsCard title="Pes final" value={`${formatNumber(stats.current)} kg`} subtitle={`${formatNumber(Math.abs(stats.change))} kg en el període`} trend={stats.change < 0 ? 'down' : stats.change > 0 ? 'up' : 'neutral'} color="blue" />
                    <StatsCard title="Ritme setmanal" value={`${stats.weeklyRate > 0 ? '+' : ''}${formatNumber(stats.weeklyRate)} kg`} subtitle={`${formatNumber(stats.changePercent)}% acumulat`} trend={stats.weeklyRate < 0 ? 'down' : stats.weeklyRate > 0 ? 'up' : 'neutral'} color={stats.weeklyRate <= 0 ? 'green' : 'red'} />
                    <StatsCard title="Mitjana" value={`${formatNumber(stats.average)} kg`} subtitle={`${stats.recordCount} registres`} color="purple" />
                    <StatsCard title="Variabilitat" value={`${formatNumber(stats.volatility)} kg`} subtitle={`${formatNumber(stats.min)} – ${formatNumber(stats.max)} kg`} color="green" />
                  </div>
                  <section className="panel p-4 sm:p-6">
                    <div className="mb-4 flex items-start justify-between gap-4">
                      <div>
                        <h3 className="section-title">Evolució del pes</h3>
                        <p className="section-subtitle">Registre diari i tendència suavitzada.</p>
                      </div>
                      <span className="hidden rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500 sm:inline">Últim: {formatNumber(stats.current)} kg</span>
                    </div>
                    <WeightChart data={filteredData} />
                  </section>
                  <div className="grid gap-5 xl:grid-cols-[1.45fr_1fr]">
                    <BmiSection data={filteredData} currentBmi={stats.currentBmi} />
                    <div className="panel p-5 sm:p-6">
                      <p className="eyebrow">Lectura ràpida</p>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">Dades clau del període</h3>
                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <MiniStat label="Mínim" value={`${formatNumber(stats.min)} kg`} />
                        <MiniStat label="Màxim" value={`${formatNumber(stats.max)} kg`} />
                        <MiniStat label="Canvi total" value={`${stats.change > 0 ? '+' : ''}${formatNumber(stats.change)} kg`} />
                        <MiniStat label="Registres" value={String(stats.recordCount)} />
                      </div>
                      <p className="mt-5 text-xs leading-relaxed text-slate-400">Les xifres descriuen els teus registres; no substitueixen l’avaluació d’un professional sanitari.</p>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'analysis' && (
                <Suspense fallback={<SectionLoading />}>
                  <AdvancedAnalytics data={filteredData} />
                </Suspense>
              )}

              {activeTab === 'history' && (
                <Suspense fallback={<SectionLoading />}>
                  <div className="space-y-5">
                    <Calendar data={filteredData} />
                    <AggregatedStats data={filteredData} onDelete={date => setRecordToDelete(date)} />
                  </div>
                </Suspense>
              )}

              {activeTab === 'prediction' && (
                <Suspense fallback={<SectionLoading />}>
                  <PredictionSection data={filteredData} />
                </Suspense>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pb-[max(0.6rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur sm:hidden" aria-label="Navegació principal">
        {tabOptions.map(tab => (
          <button key={tab.id} onClick={() => selectTab(tab.id)} className={`flex flex-col items-center gap-1 rounded-lg py-1.5 ${activeTab === tab.id ? 'text-blue-600' : 'text-slate-400'}`}>
            <span className="h-5 w-5"><TabIcon tab={tab.id} /></span>
            <span className="text-[10px] font-semibold">{tab.label}</span>
          </button>
        ))}
      </nav>

      <button onClick={() => setIsModalOpen(true)} className="fixed bottom-[5.25rem] right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-slate-900 text-white shadow-xl shadow-slate-900/20 transition active:scale-95 sm:hidden" aria-label="Afegir registre">
        <PlusIcon />
      </button>

      <AnimatePresence>
        {notice && (
          <motion.div role="status" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} className="fixed bottom-24 left-1/2 z-[80] -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xl sm:bottom-8">
            {notice}
          </motion.div>
        )}
      </AnimatePresence>

      <AddWeightModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleSaveRecord} />
      <ConfirmModal isOpen={recordToDelete !== null} title="Eliminar registre" message="S’eliminarà aquest registre del dispositiu. Aquesta acció no es pot desfer." onConfirm={() => void confirmDelete()} onCancel={() => setRecordToDelete(null)} />
    </div>
  );
}

function toInputDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const MiniStat: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-xl bg-slate-50 px-4 py-3">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
    <p className="mt-1 text-lg font-bold text-slate-800">{value}</p>
  </div>
);

const LoadingView = () => (
  <div className="grid animate-pulse gap-4">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{[1, 2, 3, 4].map(id => <div key={id} className="h-28 rounded-xl bg-white" />)}</div>
    <div className="h-[430px] rounded-xl bg-white" />
  </div>
);

const SectionLoading = () => <div className="panel h-72 animate-pulse bg-white" />;

const IconBase: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = 'h-full w-full' }) => <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>{children}</svg>;
const ScaleIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v17m-7 0h14M5 7h14M7 7l-4 9h8L7 7Zm10 0-4 9h8l-4-9Z" /></IconBase>;
const ChartIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" d="M4 19V5m0 14h16M8 15l3-4 3 2 5-7" /></IconBase>;
const AnalysisIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" d="M5 20V10m7 10V4m7 16v-7" /></IconBase>;
const HistoryIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 1 0 2.3-5.7L4 8m0-4v4h4m4-1v5l3 2" /></IconBase>;
const SparkIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 12 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></IconBase>;
const TabIcon: React.FC<{ tab: ActiveTab }> = ({ tab }) => {
  if (tab === 'analysis') return <AnalysisIcon />;
  if (tab === 'history') return <HistoryIcon />;
  if (tab === 'prediction') return <SparkIcon />;
  return <ChartIcon />;
};
const PlusIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M12 5v14M5 12h14" /></IconBase>;
const DownloadIcon = () => <IconBase><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m-4-4 4 4 4-4M5 20h14" /></IconBase>;
const RefreshIcon: React.FC<{ spinning: boolean }> = ({ spinning }) => <IconBase className={`h-full w-full ${spinning ? 'animate-spin' : ''}`}><path strokeLinecap="round" strokeLinejoin="round" d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7" /></IconBase>;

export default App;
