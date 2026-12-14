import React, { useEffect, useRef, useState } from 'react';
import { Calendar, X } from 'lucide-react';
import type { EntryUnitType, OwnerWorkEntry, OwnerWorkInput } from '../types/database';
import { formatDisplayDate, getTodayISODate, parseManualDateInput } from '../utils/date';
import { AutocompleteInput } from './AutocompleteInput';

interface OwnerWorkModalProps {
  isOpen: boolean;
  companies: string[];
  editingEntry?: OwnerWorkEntry | null;
  onClose: () => void;
  onSave: (
    input: OwnerWorkInput,
    options: { addAnother: boolean; editingId?: string; clientRequestId: string }
  ) => Promise<void>;
}

const SHIFT_PRESETS = ['0', '0.5', '1', '1.5', '2', '2.5', '3'];
const HOURS_PRESETS = ['1', '2', '4', '6', '8', '10', '12'];

export const OwnerWorkModal: React.FC<OwnerWorkModalProps> = ({
  isOpen,
  companies,
  editingEntry,
  onClose,
  onSave,
}) => {
  const isEditing = Boolean(editingEntry);
  const tonneRef = useRef<HTMLInputElement>(null);

  const [entryDate, setEntryDate] = useState(getTodayISODate());
  const [manualDateText, setManualDateText] = useState(formatDisplayDate(getTodayISODate()));
  const [tonneText, setTonneText] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [entryType, setEntryType] = useState<EntryUnitType>('shift');
  const [shiftText, setShiftText] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setEntryDate(editingEntry.entry_date);
      setManualDateText(formatDisplayDate(editingEntry.entry_date));
      setTonneText(String(editingEntry.tonne));
      setCompanyName(editingEntry.company_name);
      setEntryType(editingEntry.entry_type || 'shift');
      setShiftText(String(editingEntry.shift));
    } else {
      const today = getTodayISODate();
      setEntryDate(today);
      setManualDateText(formatDisplayDate(today));
      setTonneText('');
      setCompanyName('');
      setEntryType('shift');
      setShiftText('1');
    }
    setError(null);
  }, [isOpen, editingEntry]);

  if (!isOpen) return null;

  const submitForm = async (addAnother: boolean) => {
    setError(null);

    const parsedDate = parseManualDateInput(manualDateText) || entryDate;
    if (!parsedDate || !/^\d{4}-\d{2}-\d{2}$/.test(parsedDate)) {
      setError('Please enter a valid date (DD/MM/YYYY or YYYY-MM-DD).');
      return;
    }

    const numericTonne = Number(tonneText);
    if (tonneText.trim() === '' || Number.isNaN(numericTonne) || numericTonne < 0) {
      setError('Please enter a valid Tonne value.');
      return;
    }

    if (!companyName.trim()) {
      setError('Company Name is required.');
      return;
    }

    const numericShift = Number(shiftText);
    if (shiftText.trim() === '' || Number.isNaN(numericShift) || numericShift < 0) {
      setError('Please enter a valid non-negative Shift / Hours value.');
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
          entry_date: parsedDate,
          tonne: numericTonne,
          company_name: companyName.trim(),
          entry_type: entryType,
          shift: numericShift,
        },
        { addAnother, editingId: editingEntry?.id, clientRequestId }
      );

      if (addAnother) {
        setTonneText('');
        setCompanyName('');
        setEntryType('shift');
        setShiftText('1');
        setTimeout(() => tonneRef.current?.focus(), 50);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save owner work.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-work-title"
    >
      <div className="max-h-[95dvh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl sm:p-6 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
          <div>
            <h2
              id="owner-work-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {isEditing ? 'Edit Owner Work' : 'Add Owner Work'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Record Date, Tonne, Company, and Shift.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close"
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

          {/* Date */}
          <div>
            <label
              htmlFor="owner-date-manual"
              className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <span>
                Date <span className="text-rose-600">*</span>
              </span>
              <span className="text-xs font-normal text-slate-400">DD/MM/YYYY or pick</span>
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                id="owner-date-manual"
                type="text"
                value={manualDateText}
                onChange={(e) => {
                  setManualDateText(e.target.value);
                  const parsed = parseManualDateInput(e.target.value);
                  if (parsed) setEntryDate(parsed);
                }}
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
                  onChange={(e) => {
                    setEntryDate(e.target.value);
                    setManualDateText(e.target.value ? formatDisplayDate(e.target.value) : '');
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Tonne */}
          <div>
            <label
              htmlFor="owner-tonne"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              Tonne <span className="text-rose-600">*</span>
            </label>
            <input
              ref={tonneRef}
              id="owner-tonne"
              type="number"
              step="any"
              min="0"
              inputMode="decimal"
              value={tonneText}
              onChange={(e) => setTonneText(e.target.value)}
              placeholder="e.g. 15, 20, 25.5"
              required
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          {/* Company */}
          <AutocompleteInput
            label="Company"
            value={companyName}
            onChange={setCompanyName}
            options={companies}
            placeholder="Enter company name"
            required
          />

          {/* Shift / Hours */}
          <div>
            <label
              htmlFor="owner-shift"
              className="mb-1.5 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-200"
            >
              <span>
                Shift / Hours <span className="text-rose-600">*</span>
              </span>
              <span className="text-xs font-normal text-slate-400">Select or type manually</span>
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <select
                aria-label="Shift or Hours type"
                value={entryType}
                onChange={(e) => {
                  const nextType = e.target.value as EntryUnitType;
                  setEntryType(nextType);
                  if (nextType === 'hours' && shiftText === '1') setShiftText('8');
                  else if (nextType === 'shift' && shiftText === '8') setShiftText('1');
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
                  if (e.target.value !== 'custom') setShiftText(e.target.value);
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
                id="owner-shift"
                type="number"
                step="any"
                min="0"
                inputMode="decimal"
                value={shiftText}
                onChange={(e) => setShiftText(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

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
