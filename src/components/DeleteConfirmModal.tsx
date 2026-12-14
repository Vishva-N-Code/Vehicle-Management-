import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { DailyEntry } from '../types/database';
import { formatDisplayDate } from '../utils/date';

interface DeleteConfirmModalProps {
  entry: DailyEntry | null;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const DeleteConfirmModal: React.FC<DeleteConfirmModalProps> = ({
  entry,
  isDeleting,
  onConfirm,
  onCancel,
}) => {
  if (!entry) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="delete-modal-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Delete Entry?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This action cannot be undone.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm dark:border-slate-800 dark:bg-slate-800/60">
          <div className="grid grid-cols-2 gap-y-1.5 text-xs sm:text-sm">
            <span className="text-slate-500 dark:text-slate-400">Vehicle:</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {entry.vehicle_name}
            </span>
            <span className="text-slate-500 dark:text-slate-400">Date:</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {formatDisplayDate(entry.entry_date)}
            </span>
            <span className="text-slate-500 dark:text-slate-400">Company:</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {entry.company_name}
            </span>
            <span className="text-slate-500 dark:text-slate-400">Operator:</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">
              {entry.operator_name}
            </span>
            <span className="text-slate-500 dark:text-slate-400">Shift:</span>
            <span className="font-medium text-slate-900 dark:text-slate-100">{entry.shift}</span>
          </div>
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:bg-rose-700 disabled:opacity-60"
          >
            {isDeleting ? 'Deleting...' : 'Delete Entry'}
          </button>
        </div>
      </div>
    </div>
  );
};
