import React, { useEffect, useRef, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import type {
  AutocompleteOptions,
  DailyEntry,
  DailyEntryInput,
  EntryUnitType,
  VehicleCount,
} from '../types/database';
import { formatDisplayDate, getTodayISODate, parseManualDateInput } from '../utils/date';
import { AutocompleteInput } from './AutocompleteInput';

interface EntryFormModalProps {
  isOpen: boolean;
  vehicles: VehicleCount[];
  autocomplete: AutocompleteOptions;
  defaultVehicleId?: string | null;
  editingEntry?: DailyEntry | null;
  onClose: () => void;
  onSave: (
    input: DailyEntryInput,
    options: { addAnother: boolean; editingId?: string; clientRequestId: string }
  ) => Promise<void>;
}

const SHIFT_PRESETS = ['0', '0.5', '1', '1.5', '2', '2.5', '3'];
const HOURS_PRESETS = ['1', '2', '4', '6', '8', '10', '12'];

export const EntryFormModal: React.FC<EntryFormModalProps> = ({
  isOpen,
  vehicles,
  autocomplete,
  defaultVehicleId,
  editingEntry,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(editingEntry);
  const companyInputRef = useRef<HTMLInputElement>(null);

  const [vehicleId, setVehicleId] = useState('');
  const [entryDate, setEntryDate] = useState(getTodayISODate());
  const [manualDateText, setManualDateText] = useState(formatDisplayDate(getTodayISODate()));
  const [companyName, setCompanyName] = useState('');
  const [partyName, setPartyName] = useState('');
  const [entryType, setEntryType] = useState<EntryUnitType>('shift');
  const [shiftText, setShiftText] = useState('1');
  const [operatorName, setOperatorName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (editingEntry) {
      setVehicleId(editingEntry.vehicle_id);
      setEntryDate(editingEntry.entry_date);
      setManualDateText(formatDisplayDate(editingEntry.entry_date));
      setCompanyName(editingEntry.company_name);
      setPartyName(editingEntry.party_name || '');
      setEntryType(editingEntry.entry_type || 'shift');
      setShiftText(String(editingEntry.shift));
      setOperatorName(editingEntry.operator_name);
    } else {
      const today = getTodayISODate();
      setVehicleId(defaultVehicleId || vehicles[0]?.vehicle_id || '');
      setEntryDate(today);
      setManualDateText(formatDisplayDate(today));
      setCompanyName('');
      setPartyName('');
      setEntryType('shift');
      setShiftText('1');
      setOperatorName('');
    }
    setError(null);
  }, [isOpen, editingEntry, defaultVehicleId, vehicles]);

  if (!isOpen) return null;

  const handleDatePickerChange = (iso: string) => {
    setEntryDate(iso);
    setManualDateText(iso ? formatDisplayDate(iso) : '');
    setError(null);
  };

  const handleManualDateChange = (raw: string) => {
    setManualDateText(raw);
    const parsed = parseManualDateInput(raw);
    if (parsed) {
      setEntryDate(parsed);
    }
  };

  const submitForm = async (addAnother: boolean) => {
    setError(null);

    if (!vehicleId) {
      setError('Please select a vehicle.');
      return;
    }

    const parsedDate = parseManualDateInput(manualDateText) || entryDate;
    if (!parsedDate || !/^\d{4}-\d{2}-\d{2}$/.test(parsedDate)) {
      setError('Please enter a valid date (DD/MM/YYYY or YYYY-MM-DD).');
      return;
    }

    if (!companyName.trim()) {
      setError('Company Name is required.');
      return;
    }

    const numericShift = Number(shiftText);
    if (shiftText.trim() === '' || Number.isNaN(numericShift) || numericShift < 0) {
      setError('Please enter a valid non-negative numeric shift (e.g. 0, 0.5, 1, 1.5).');
      return;
    }

    if (!operatorName.trim()) {
      setError('Operator Name is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const clientRequestId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

      await onSave(
        {
          vehicle_id: vehicleId,
          entry_date: parsedDate,
          company_name: companyName.trim(),
          party_name: partyName.trim(),
          entry_type: entryType,
          shift: numericShift,
          operator_name: operatorName.trim(),
        },
        {
          addAnother,
          editingId: editingEntry?.id,
          clientRequestId,
        }
      );

      if (addAnother) {
        setCompanyName('');
        setPartyName('');
        setEntryType('shift');
        setShiftText('1');
        setOperatorName('');
        setTimeout(() => companyInputRef.current?.focus(), 50);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-form-title"
    >
      <div className="max-h-[95dvh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div>
            <h2
              id="entry-form-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {isEditing ? 'Edit Vehicle Entry' : 'Add Vehicle Daily Entry'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isEditing
                ? 'Changes are saved immediately to the cloud database.'
                : 'Multiple entries per date, vehicle, or operator are supported.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close form"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitForm(false);
          }}
          className="mt-4 space-y-4"
        >
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* 1. Vehicle */}
          <div>
            <label
              htmlFor="entry-vehicle"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Vehicle <span className="text-rose-600">*</span>
            </label>
            <select
              id="entry-vehicle"
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {vehicles.map((v) => (
                <option key={v.vehicle_id} value={v.vehicle_id}>
                  {v.vehicle_name}
                </option>
              ))}
            </select>
          </div>

          {/* 2. Date (both manual entry and date picker) */}
          <div>
            <label
              htmlFor="entry-date-manual"
              className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <span>
                Date <span className="text-rose-600">*</span>
              </span>
              <span className="text-xs font-normal text-slate-400">DD/MM/YYYY or pick</span>
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                id="entry-date-manual"
                type="text"
                value={manualDateText}
                onChange={(e) => handleManualDateChange(e.target.value)}
                placeholder="DD/MM/YYYY"
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="relative flex items-center">
                <Calendar className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  aria-label="Date picker"
                  type="date"
                  value={entryDate}
                  onChange={(e) => handleDatePickerChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* 3. Company Name */}
          <AutocompleteInput
            label="Company Name"
            value={companyName}
            onChange={setCompanyName}
            options={autocomplete.companies}
            placeholder="Enter company name"
            required
            inputRef={companyInputRef}
          />

          {/* 4. Party Name */}
          <AutocompleteInput
            label="Party Name"
            value={partyName}
            onChange={setPartyName}
            options={autocomplete.parties}
            placeholder="Enter party name (optional)"
            optionalTag
          />

          {/* 5. Shift / Hours (Dropdown + Manual Entry) */}
          <div>
            <label
              htmlFor="entry-shift"
              className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <span>
                Shift / Hours <span className="text-rose-600">*</span>
              </span>
              <span className="text-xs font-normal text-slate-400">
                Select or type manually
              </span>
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label="Shift or Hours type"
                value={entryType}
                onChange={(e) => {
                  const nextType = e.target.value as EntryUnitType;
                  setEntryType(nextType);
                  if (nextType === 'hours' && shiftText === '1') {
                    setShiftText('8');
                  } else if (nextType === 'shift' && shiftText === '8') {
                    setShiftText('1');
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="shift">Shift</option>
                <option value="hours">Hours</option>
              </select>

              <select
                aria-label="Preset value"
                value={
                  (entryType === 'hours' ? HOURS_PRESETS : SHIFT_PRESETS).includes(shiftText)
                    ? shiftText
                    : 'custom'
                }
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    setShiftText(e.target.value);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {(entryType === 'hours' ? HOURS_PRESETS : SHIFT_PRESETS).map((val) => (
                  <option key={val} value={val}>
                    {val} {entryType === 'hours' ? 'Hrs' : 'Shift'}
                  </option>
                ))}
                <option value="custom">Custom (Manual)</option>
              </select>

              <input
                id="entry-shift"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={shiftText}
                onChange={(e) => setShiftText(e.target.value)}
                placeholder={entryType === 'hours' ? 'e.g. 8, 9.5' : 'e.g. 1, 1.5'}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* 6. Operator Name */}
          <AutocompleteInput
            label="Operator Name"
            value={operatorName}
            onChange={setOperatorName}
            options={autocomplete.operators}
            placeholder="Enter operator name"
            required
          />

          {/* Form Buttons */}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              CANCEL
            </button>
            {!isEditing && (
              <button
                type="button"
                onClick={() => void submitForm(true)}
                disabled={isSubmitting}
                className="rounded-lg border border-blue-600 bg-blue-50 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-50 dark:border-blue-500 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/60"
              >
                {isSubmitting ? 'SAVING...' : 'SAVE & ADD ANOTHER'}
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'SAVING...' : 'SAVE'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
