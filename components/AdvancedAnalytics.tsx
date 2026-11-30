import React, { useState } from 'react';
import { WeightRecord } from '../types';
import DistributionChart from './DistributionChart';
import WeekdayAnalysis from './WeekdayAnalysis';
import WeeklyChangeChart from './WeeklyChangeChart';
import ChangeHistogram from './ChangeHistogram';

interface AdvancedAnalyticsProps {
  data: WeightRecord[];
}

const AdvancedAnalytics: React.FC<AdvancedAnalyticsProps> = ({ data }) => {
  const [period, setPeriod] = useState<'month' | 'week' | '15days' | 'quarter'>('month');

  return (
    <div className="space-y-6">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
          <div>
            <h3 className="section-title flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Distribució i Volatilitat
            </h3>
            <p className="section-subtitle">Compara el rang, la mitjana i l'estabilitat entre períodes.</p>
          </div>

          <div className="segmented-control shrink-0 overflow-x-auto">
            <button onClick={() => setPeriod('week')} className={period === 'week' ? 'is-active' : ''}>Setmana</button>
            <button onClick={() => setPeriod('15days')} className={period === '15days' ? 'is-active' : ''}>15 dies</button>
            <button onClick={() => setPeriod('month')} className={period === 'month' ? 'is-active' : ''}>Mes</button>
            <button onClick={() => setPeriod('quarter')} className={period === 'quarter' ? 'is-active' : ''}>Trimestre</button>
          </div>
        </div>

        <DistributionChart data={data} period={period} />
      </div>
      <WeeklyChangeChart data={data} />
      <ChangeHistogram data={data} />
      <WeekdayAnalysis data={data} />
    </div>
  );
};

export default AdvancedAnalytics;