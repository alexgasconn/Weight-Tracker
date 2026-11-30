import { WeightRecord, StatGroup, SummaryStats, TimeRange, WeekdayStat } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export const groupData = (data: WeightRecord[], period: 'year' | 'month' | 'week' | 'day' | '15days' | 'quarter'): StatGroup[] => {
  const groups: Record<string, StatGroup> = {};

  data.forEach(record => {
    const date = record.date;
    let key = '';
    let label = '';

    if (period === 'year') {
      key = date.getFullYear().toString();
      label = key;
    } else if (period === '15days') {
      const year = date.getFullYear();
      const month = date.getMonth();
      const half = Math.floor((date.getDate() - 1) / 15); // 0 => days 1-15, 1 => days 16-end
      key = `${year}-${month}-H${half}`;
      const startDay = half * 15 + 1;
      // compute end day (handle month length)
      const lastDay = new Date(year, month + 1, 0).getDate();
      const endDay = half === 0 ? Math.min(15, lastDay) : lastDay;
      const monthName = date.toLocaleDateString('ca-ES', { month: 'short' });
      label = `${startDay}-${endDay} ${monthName} ${year}`;
    } else if (period === 'month') {
      const month = date.getMonth();
      const year = date.getFullYear();
      key = `${year}-${month}`;
      label = date.toLocaleDateString('ca-ES', { month: 'long', year: 'numeric' });
      label = label.charAt(0).toUpperCase() + label.slice(1);
    } else if (period === 'quarter') {
      const year = date.getFullYear();
      const quarter = Math.floor(date.getMonth() / 3) + 1;
      key = `${year}-Q${quarter}`;
      label = `Trimestre ${quarter}, ${year}`;
    } else if (period === 'week') {
      const [year, week] = getWeekNumber(date);
      key = `${year}-W${week.toString().padStart(2, '0')}`;
      label = `Setmana ${week}, ${year}`;
    } else if (period === 'day') {
      // Create a unique key for the day
      key = date.toISOString().split('T')[0];
      label = date.toLocaleDateString('ca-ES', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
      label = label.charAt(0).toUpperCase() + label.slice(1);
    }

    if (!groups[key]) {
      groups[key] = {
        key,
        label,
        count: 0,
        sum: 0,
        avg: 0,
        min: record.weight,
        max: record.weight,
        firstDate: date,
        lastDate: date
      };
    }

    const g = groups[key];
    g.count++;
    g.sum += record.weight;
    g.min = Math.min(g.min, record.weight);
    g.max = Math.max(g.max, record.weight);
    if (date < g.firstDate) g.firstDate = date;
    if (date > g.lastDate) g.lastDate = date;
  });

  // Calculate averages and convert to array
  return Object.values(groups)
    .map(g => ({
      ...g,
      avg: g.sum / g.count
    }))
    .sort((a, b) => b.firstDate.getTime() - a.firstDate.getTime()); // Newest first
};

// Helper to get ISO week number
function getWeekNumber(d: Date): [number, number] {
  d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  var weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return [d.getUTCFullYear(), weekNo];
}

// --- NEW ANALYTICS FUNCTIONS ---

/**
 * Calculates a Moving Average (Rolling Mean) for the dataset.
 */
export const calculateMovingAverage = (data: WeightRecord[], windowSize: number) => {
  let rollingSum = 0;

  return data.map((record, index) => {
    rollingSum += record.weight;
    if (index >= windowSize) rollingSum -= data[index - windowSize].weight;
    const sampleCount = Math.min(index + 1, windowSize);
    return {
      ...record,
      movingAverage: rollingSum / sampleCount
    };
  });
};

export const filterRecordsByRange = (
  data: WeightRecord[],
  timeRange: TimeRange,
  customStart?: string,
  customEnd?: string
): WeightRecord[] => {
  if (data.length === 0) return [];
  if (timeRange === TimeRange.ALL) return data;

  if (timeRange === TimeRange.CUSTOM) {
    const start = customStart ? new Date(`${customStart}T00:00:00`) : null;
    const end = customEnd ? new Date(`${customEnd}T23:59:59.999`) : null;
    return data.filter(record =>
      (!start || record.date >= start) && (!end || record.date <= end)
    );
  }

  const latest = data[data.length - 1].date;
  const cutoff = new Date(latest);
  if (timeRange === TimeRange.WEEK2) cutoff.setDate(cutoff.getDate() - 14);
  if (timeRange === TimeRange.MONTH1) cutoff.setMonth(cutoff.getMonth() - 1);
  if (timeRange === TimeRange.MONTH3) cutoff.setMonth(cutoff.getMonth() - 3);
  if (timeRange === TimeRange.MONTH6) cutoff.setMonth(cutoff.getMonth() - 6);
  if (timeRange === TimeRange.YEAR1) cutoff.setFullYear(cutoff.getFullYear() - 1);
  if (timeRange === TimeRange.YEAR2) cutoff.setFullYear(cutoff.getFullYear() - 2);
  return data.filter(record => record.date >= cutoff);
};

export const calculateSummaryStats = (data: WeightRecord[]): SummaryStats | null => {
  if (data.length === 0) return null;

  let sum = 0;
  let min = Number.POSITIVE_INFINITY;
  let max = Number.NEGATIVE_INFINITY;

  for (const record of data) {
    sum += record.weight;
    min = Math.min(min, record.weight);
    max = Math.max(max, record.weight);
  }

  const first = data[0];
  const last = data[data.length - 1];
  const average = sum / data.length;
  let squaredDifferences = 0;
  for (const record of data) {
    squaredDifferences += (record.weight - average) ** 2;
  }

  const elapsedDays = Math.max(1, (last.date.getTime() - first.date.getTime()) / DAY_MS);
  const change = last.weight - first.weight;
  return {
    current: last.weight,
    currentBmi: last.bmi,
    start: first.weight,
    change,
    changePercent: first.weight === 0 ? 0 : (change / first.weight) * 100,
    average,
    min,
    max,
    volatility: Math.sqrt(squaredDifferences / data.length),
    weeklyRate: (change / elapsedDays) * 7,
    recordCount: data.length
  };
};

const quantile = (sorted: number[], q: number): number => {
  if (sorted.length === 0) return 0;
  const position = (sorted.length - 1) * q;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
};

const dayNumber = (date: Date) => Math.round(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);

/**
 * Canvis entre registres de dies consecutius. Els buits es descarten per no atribuir
 * a un sol dia canvis acumulats durant diversos dies.
 */
export const getConsecutiveDayChanges = (data: WeightRecord[]): { date: Date; change: number }[] => {
  const changes: { date: Date; change: number }[] = [];
  for (let index = 1; index < data.length; index++) {
    if (dayNumber(data[index].date) - dayNumber(data[index - 1].date) === 1) {
      changes.push({ date: data[index].date, change: data[index].weight - data[index - 1].weight });
    }
  }
  return changes;
};

export const calculateWeekdayStats = (
  data: WeightRecord[],
  metric: 'change' | 'weight' = 'change'
): WeekdayStat[] => {
  const labels = ['dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte', 'diumenge'];
  const shortLabels = ['Dl', 'Dt', 'Dc', 'Dj', 'Dv', 'Ds', 'Dg'];
  const valuesByDay: number[][] = Array.from({ length: 7 }, () => []);

  const samples = metric === 'weight'
    ? data.map(record => ({ date: record.date, change: record.weight }))
    : getConsecutiveDayChanges(data);

  samples.forEach(({ date, change }) => {
    valuesByDay[(date.getDay() + 6) % 7].push(change);
  });

  return valuesByDay.map((values, index) => {
    const sorted = [...values].sort((a, b) => a - b);
    const sum = sorted.reduce((total, value) => total + value, 0);
    return {
      day: index,
      label: labels[index].charAt(0).toUpperCase() + labels[index].slice(1),
      shortLabel: shortLabels[index],
      count: sorted.length,
      average: sorted.length ? sum / sorted.length : 0,
      median: quantile(sorted, 0.5),
      min: sorted[0] ?? 0,
      max: sorted[sorted.length - 1] ?? 0,
      q1: quantile(sorted, 0.25),
      q3: quantile(sorted, 0.75)
    };
  });
};

export interface WeeklyChange {
  key: string;
  label: string;
  startDate: Date;
  average: number;
  change: number;
}

/** Canvi de la mitjana de cada setmana respecte a la setmana anterior (només setmanes pròximes). */
export const calculateWeeklyChanges = (data: WeightRecord[]): WeeklyChange[] => {
  const weeks = groupData(data, 'week').reverse();
  const result: WeeklyChange[] = [];

  for (let index = 1; index < weeks.length; index++) {
    const gapDays = (weeks[index].firstDate.getTime() - weeks[index - 1].firstDate.getTime()) / DAY_MS;
    if (gapDays > 10) continue;
    result.push({
      key: weeks[index].key,
      label: weeks[index].label,
      startDate: weeks[index].firstDate,
      average: weeks[index].avg,
      change: weeks[index].avg - weeks[index - 1].avg
    });
  }
  return result;
};

export interface ChangeBin {
  from: number;
  to: number;
  center: number;
  count: number;
}

export const calculateChangeHistogram = (data: WeightRecord[], binSize = 0.25) => {
  const changes = getConsecutiveDayChanges(data).map(item => item.change);
  if (changes.length === 0) return { bins: [] as ChangeBin[], total: 0, median: 0, riseShare: 0 };

  const limit = Math.max(binSize, Math.ceil(Math.max(...changes.map(Math.abs)) / binSize) * binSize);
  const binCount = Math.round((limit * 2) / binSize);
  const bins: ChangeBin[] = Array.from({ length: binCount }, (_, index) => {
    const from = -limit + index * binSize;
    return { from, to: from + binSize, center: from + binSize / 2, count: 0 };
  });

  changes.forEach(change => {
    const index = Math.min(binCount - 1, Math.max(0, Math.floor((change + limit) / binSize)));
    bins[index].count++;
  });

  const sorted = [...changes].sort((a, b) => a - b);
  return {
    bins,
    total: changes.length,
    median: quantile(sorted, 0.5),
    riseShare: changes.filter(change => change > 0).length / changes.length
  };
};

