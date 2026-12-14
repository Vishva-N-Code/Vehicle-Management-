import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EntriesTable } from './EntriesTable';
import type { DailyEntry } from '../types/database';

const SAMPLE_ENTRIES: DailyEntry[] = [
  {
    id: 'e1',
    vehicle_id: 'v1',
    vehicle_name: 'Liugong 1',
    entry_date: '2026-12-14',
    company_name: 'ABC Company',
    party_name: 'Party A',
    entry_type: 'shift',
    shift: 1.5,
    operator_name: 'Kumar',
    created_at: '2026-12-14T10:00:00Z',
    updated_at: '2026-12-14T10:00:00Z',
  },
];

describe('EntriesTable', () => {
  it('renders entry data and triggers edit and delete callbacks', () => {
    const onEdit = vi.fn();
    const onDelete = vi.fn();

    render(
      <EntriesTable
        entries={SAMPLE_ENTRIES}
        totalCount={1}
        page={0}
        pageSize={25}
        isLoading={false}
        showVehicleColumn
        sortBy="entry_date"
        sortDir="desc"
        onSortChange={vi.fn()}
        onPageChange={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getAllByText('14/12/2026').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Liugong 1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('ABC Company').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Kumar').length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole('button', { name: /Edit/i })[0]);
    expect(onEdit).toHaveBeenCalledWith(SAMPLE_ENTRIES[0]);

    fireEvent.click(screen.getAllByRole('button', { name: /Delete/i })[0]);
    expect(onDelete).toHaveBeenCalledWith(SAMPLE_ENTRIES[0]);
  });
});
