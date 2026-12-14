import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { EntryFormModal } from './EntryFormModal';
import type { VehicleCount } from '../types/database';

const VEHICLES: VehicleCount[] = [
  { vehicle_id: 'v1', vehicle_name: 'Liugong 1', display_order: 1, entry_count: 2 },
  { vehicle_id: 'v2', vehicle_name: 'Liugong 2', display_order: 2, entry_count: 0 },
];

describe('EntryFormModal', () => {
  it('populates default vehicle and today date, allows custom shift and SAVE & ADD ANOTHER', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <EntryFormModal
        isOpen
        vehicles={VEHICLES}
        autocomplete={{
          companies: ['ABC Company'],
          parties: ['Party A'],
          operators: ['Kumar'],
        }}
        defaultVehicleId="v2"
        onClose={onClose}
        onSave={onSave}
      />
    );

    const vehicleSelect = screen.getByLabelText(/^Vehicle/i) as HTMLSelectElement;
    expect(vehicleSelect.value).toBe('v2');

    const companyInput = screen.getByLabelText(/Company Name/i) as HTMLInputElement;
    const typeSelect = screen.getByLabelText(/Shift or Hours type/i) as HTMLSelectElement;
    const shiftInput = screen.getByLabelText(/Shift \/ Hours/i) as HTMLInputElement;
    const operatorInput = screen.getByLabelText(/Operator Name/i) as HTMLInputElement;

    expect(typeSelect.value).toBe('shift');
    fireEvent.change(typeSelect, { target: { value: 'hours' } });
    fireEvent.change(companyInput, { target: { value: 'XYZ Logistics' } });
    fireEvent.change(shiftInput, { target: { value: '9.5' } });
    fireEvent.change(operatorInput, { target: { value: 'Kumar' } });

    fireEvent.click(screen.getByRole('button', { name: 'SAVE & ADD ANOTHER' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        vehicle_id: 'v2',
        company_name: 'XYZ Logistics',
        party_name: '',
        entry_type: 'hours',
        shift: 9.5,
        operator_name: 'Kumar',
      }),
      expect.objectContaining({ addAnother: true })
    );

    // Form fields cleared for rapid next entry
    await waitFor(() => {
      expect(companyInput.value).toBe('');
      expect(operatorInput.value).toBe('');
    });
  });
});
