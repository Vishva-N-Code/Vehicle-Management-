import type { DailyEntry, OtherWorkEntry, OwnerWorkEntry } from '../types/database';
import { formatDisplayDate } from './date';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildEntriesCSV(entries: DailyEntry[]): string {
  const header = ['Date', 'Vehicle', 'Company', 'Party', 'Shift / Hours', 'Operator'];
  const rows = entries.map((entry) => [
    formatDisplayDate(entry.entry_date),
    entry.vehicle_name,
    entry.company_name,
    entry.party_name || '',
    `${entry.shift} ${entry.entry_type === 'hours' ? 'Hours' : 'Shift'}`,
    entry.operator_name,
  ]);

  const lines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  // UTF-8 BOM so Excel opens special characters & columns cleanly
  return `\uFEFF${lines.join('\r\n')}`;
}

export function downloadEntriesCSV(entries: DailyEntry[], filenamePrefix = 'vehicle-entries'): void {
  const csv = buildEntriesCSV(entries);
  triggerCsvDownload(csv, filenamePrefix);
}

export function downloadOwnerWorksCSV(entries: OwnerWorkEntry[]): void {
  const header = ['Date', 'Tonne', 'Company', 'Shift / Hours'];
  const rows = entries.map((e) => [
    formatDisplayDate(e.entry_date),
    e.tonne,
    e.company_name,
    `${e.shift} ${e.entry_type === 'hours' ? 'Hours' : 'Shift'}`,
  ]);
  const lines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  triggerCsvDownload(`\uFEFF${lines.join('\r\n')}`, 'owner-works');
}

export function downloadOtherWorksCSV(entries: OtherWorkEntry[]): void {
  const header = ['Date', 'Party', 'Company', 'Vehicle', 'Shift / Hours'];
  const rows = entries.map((e) => [
    formatDisplayDate(e.entry_date),
    e.party_name,
    e.company_name,
    e.vehicle_name,
    `${e.shift} ${e.entry_type === 'hours' ? 'Hours' : 'Shift'}`,
  ]);
  const lines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(','));
  triggerCsvDownload(`\uFEFF${lines.join('\r\n')}`, 'other-works');
}

function triggerCsvDownload(csv: string, filenamePrefix: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const timestamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenamePrefix}-${timestamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
