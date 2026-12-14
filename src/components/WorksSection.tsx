import React from 'react';
import { ChevronLeft, ChevronRight, Download, Pencil, Plus, Trash2 } from 'lucide-react';
import type { OtherWorkEntry, OwnerWorkEntry } from '../types/database';
import { formatDisplayDate } from '../utils/date';

interface OwnerWorksPanelProps {
  entries: OwnerWorkEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  onAdd: () => void;
  onEdit: (entry: OwnerWorkEntry) => void;
  onDelete: (entry: OwnerWorkEntry) => void;
  onExport: () => void;
  onPageChange: (next: number) => void;
}

export const OwnerWorksPanel: React.FC<OwnerWorksPanelProps> = ({
  entries,
  totalCount,
  page,
  pageSize,
  isLoading,
  onAdd,
  onEdit,
  onDelete,
  onExport,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startRow = totalCount === 0 ? 0 : page * pageSize + 1;
  const endRow = Math.min(totalCount, (page + 1) * pageSize);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Owner Work</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Date, Tonne, Company, and Shift ({totalCount} {totalCount === 1 ? 'record' : 'records'})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExport}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Owner Work
          </button>
        </div>
      </div>

      {isLoading && entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading owner work records...
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No owner work records found.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Tonne</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Shift / Hours</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                      {formatDisplayDate(entry.entry_date)}
                    </td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-800 dark:text-slate-200">
                      {entry.tonne} T
                    </td>
                    <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                      {entry.company_name}
                    </td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                      {entry.shift} {entry.entry_type === 'hours' ? 'Hrs' : 'Shift'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(entry)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 sm:hidden dark:divide-slate-800">
            {entries.map((entry) => (
              <div key={entry.id} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatDisplayDate(entry.entry_date)}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {entry.shift} {entry.entry_type === 'hours' ? 'Hrs' : 'Shift'}
                  </span>
                </div>
                <div className="text-sm">
                  <div>
                    <span className="text-xs text-slate-500">Tonne: </span>
                    <span className="font-medium">{entry.tonne} T</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Company: </span>
                    <span className="font-medium">{entry.company_name}</span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <PaginationFooter
            startRow={startRow}
            endRow={endRow}
            totalCount={totalCount}
            page={page}
            totalPages={totalPages}
            isLoading={isLoading}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </section>
  );
};

interface OtherWorksPanelProps {
  entries: OtherWorkEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  onAdd: () => void;
  onEdit: (entry: OtherWorkEntry) => void;
  onDelete: (entry: OtherWorkEntry) => void;
  onExport: () => void;
  onPageChange: (next: number) => void;
}

export const OtherWorksPanel: React.FC<OtherWorksPanelProps> = ({
  entries,
  totalCount,
  page,
  pageSize,
  isLoading,
  onAdd,
  onEdit,
  onDelete,
  onExport,
  onPageChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startRow = totalCount === 0 ? 0 : page * pageSize + 1;
  const endRow = Math.min(totalCount, (page + 1) * pageSize);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">Other Works</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            External crane / forklift parties used for your work ({totalCount}{' '}
            {totalCount === 1 ? 'record' : 'records'})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExport}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Other Work
          </button>
        </div>
      </div>

      {isLoading && entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          Loading other work records...
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
          No other work records found.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Party</th>
                  <th className="px-4 py-3">Company</th>
                  <th className="px-4 py-3">Vehicle</th>
                  <th className="px-4 py-3">Shift / Hours</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {entries.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                      {formatDisplayDate(entry.entry_date)}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                      {entry.party_name}
                    </td>
                    <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                      {entry.company_name}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                        {entry.vehicle_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium whitespace-nowrap text-slate-900 dark:text-slate-100">
                      {entry.shift} {entry.entry_type === 'hours' ? 'Hrs' : 'Shift'}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(entry)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(entry)}
                          className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-slate-100 sm:hidden dark:divide-slate-800">
            {entries.map((entry) => (
              <div key={entry.id} className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {formatDisplayDate(entry.entry_date)}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    {entry.shift} {entry.entry_type === 'hours' ? 'Hrs' : 'Shift'}
                  </span>
                </div>
                <div className="text-sm">
                  <div>
                    <span className="text-xs text-slate-500">Party: </span>
                    <span className="font-medium">{entry.party_name}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Company: </span>
                    <span className="font-medium">{entry.company_name}</span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500">Vehicle: </span>
                    <span className="font-medium">{entry.vehicle_name}</span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(entry)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          <PaginationFooter
            startRow={startRow}
            endRow={endRow}
            totalCount={totalCount}
            page={page}
            totalPages={totalPages}
            isLoading={isLoading}
            onPageChange={onPageChange}
          />
        </div>
      )}
    </section>
  );
};

const PaginationFooter: React.FC<{
  startRow: number;
  endRow: number;
  totalCount: number;
  page: number;
  totalPages: number;
  isLoading: boolean;
  onPageChange: (next: number) => void;
}> = ({ startRow, endRow, totalCount, page, totalPages, isLoading, onPageChange }) => (
  <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 sm:flex-row dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
    <span>
      Showing {startRow}–{endRow} of {totalCount} records
    </span>
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={page <= 0 || isLoading}
        onClick={() => onPageChange(page - 1)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
        Prev
      </button>
      <span>
        Page {page + 1} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page + 1 >= totalPages || isLoading}
        onClick={() => onPageChange(page + 1)}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
      >
        Next
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
    </div>
  </div>
);
