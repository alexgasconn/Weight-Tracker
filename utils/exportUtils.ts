import { WeightRecord } from '../types';

const escapeCsvValue = (value: string | number): string => {
  const normalized = String(value);
  return /[";\n\r]/.test(normalized) ? `"${normalized.replace(/"/g, '""')}"` : normalized;
};

export const buildWeightCsv = (data: WeightRecord[]): string => {
  const header = ['Data', 'Pes (kg)', 'IMC'];
  const rows = data.map(record => [
    `${String(record.date.getDate()).padStart(2, '0')}/${String(record.date.getMonth() + 1).padStart(2, '0')}/${record.date.getFullYear()}`,
    record.weight.toFixed(2).replace('.', ','),
    record.bmi.toFixed(2).replace('.', ',')
  ]);

  return [header, ...rows]
    .map(row => row.map(escapeCsvValue).join(';'))
    .join('\r\n');
};

export const downloadWeightCsv = (data: WeightRecord[], filename = 'seguiment-de-pes.csv'): void => {
  const csv = `\uFEFF${buildWeightCsv(data)}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
