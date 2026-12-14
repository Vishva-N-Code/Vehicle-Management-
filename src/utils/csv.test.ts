import { describe, expect, it } from 'vitest';
import { buildEntriesCSV } from './csv';
import type { DailyEntry } from '../types/database';

describe('buildEntriesCSV', () => {
  it('builds UTF-8 BOM CSV with escaped fields and DD/MM/YYYY dates', () => {
    const entries: DailyEntry[] = [
      {
        id: '1',
        vehicle_id: 'v1',
        vehicle_name: 'Liugong 1',
        entry_date: '2026-12-14',
        company_name: 'ABC "Heavy" Co, Ltd',
        party_name: 'Party A',
        entry_type: 'shift',
        shift: 1.5,
        operator_name: 'Kumar',
        created_at: '2026-12-14T10:00:00Z',
        updated_at: '2026-12-14T10:00:00Z',
      },
    ];

    const csv = buildEntriesCSV(entries);
    expect(csv.startsWith('\uFEFFDate,Vehicle,Company,Party,Shift / Hours,Operator\r\n')).toBe(true);
    expect(csv).toContain('14/12/2026,Liugong 1,"ABC ""Heavy"" Co, Ltd",Party A,1.5 Shift,Kumar');
  });
});
