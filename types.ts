export interface WeightRecord {
  date: Date;
  weight: number;
  bmi: number; // Added BMI
  originalDateString: string;
}

export interface WeightStats {
  current: number;
  start: number;
  changeTotal: number;
  changeWeekly: number; // Avg change over last 7 entries
  min: number;
  max: number;
  bmi?: number;
  average: number;
}

export enum TimeRange {
  ALL = 'ALL',
  CUSTOM = 'CUSTOM',
  MONTH1 = '1M',
  MONTH3 = '3M',
  YEAR1 = '1Y',
  WEEK2 = '14D',
  MONTH6 = '6M',
  YEAR2 = '2Y'
}

export interface AiInsight {
  summary: string;
  advice: string;
  trend: 'positive' | 'negative' | 'stable';
}

export interface StatGroup {
  key: string;
  label: string;
  count: number;
  sum: number;
  avg: number;
  min: number;
  max: number;
  firstDate: Date;
  lastDate: Date;
}

export interface SummaryStats {
  current: number;
  currentBmi: number;
  start: number;
  change: number;
  changePercent: number;
  average: number;
  min: number;
  max: number;
  volatility: number;
  weeklyRate: number;
  recordCount: number;
}

export interface WeekdayStat {
  day: number;
  label: string;
  shortLabel: string;
  count: number;
  average: number;
  median: number;
  min: number;
  max: number;
  q1: number;
  q3: number;
}
