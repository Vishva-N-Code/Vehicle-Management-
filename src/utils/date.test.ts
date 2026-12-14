import { describe, expect, it } from 'vitest';
import { formatDisplayDate, getTodayISODate, parseManualDateInput } from './date';

describe('date utilities', () => {
  it('formats local date as YYYY-MM-DD', () => {
    const sample = new Date(2026, 11, 14, 18, 30, 0); // Dec 14, 2026
    expect(getTodayISODate(sample)).toBe('2026-12-14');
  });

  it('formats ISO date as DD/MM/YYYY', () => {
    expect(formatDisplayDate('2026-12-14')).toBe('14/12/2026');
    expect(formatDisplayDate('')).toBe('');
  });

  it('parses manual DD/MM/YYYY and YYYY-MM-DD inputs', () => {
    expect(parseManualDateInput('14/12/2026')).toBe('2026-12-14');
    expect(parseManualDateInput('1-2-2026')).toBe('2026-02-01');
    expect(parseManualDateInput('2026-12-14')).toBe('2026-12-14');
  });

  it('rejects invalid calendar dates', () => {
    expect(parseManualDateInput('31/02/2026')).toBeNull();
    expect(parseManualDateInput('not-a-date')).toBeNull();
  });
});
