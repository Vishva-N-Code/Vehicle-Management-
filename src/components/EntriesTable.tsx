import React from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Pencil, Trash2 } from 'lucide-react';
import type { DailyEntry, SortDirection, SortField } from '../types/database';
import { formatDisplayDate } from '../utils/date';

interface EntriesTableProps {
  entries: DailyEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  showVehicleColumn?: boolean;
  sortBy: SortField;
  sortDir: SortDirection;
  onSortChange: (field: SortField) => void;
  onPageChange: (nextPage: number) => void;
  onEdit: (entry: DailyEntry) => void;
  onDelete: (entry: DailyEntry) => void;
  emptyMessage?: string;
}

export const EntriesTable: React.FC<EntriesTableProps> = ({
  entries,
  totalCount,
  page,
  pageSize,
  isLoading,
  showVehicleColumn = true,
  sortBy,
  sortDir,
  onSortChange,
  onPageChange,
  onEdit,
  onDelete,
  emptyMessage = 'No records found.',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const startRow = totalCount === 0 ? 0 : page * pageSize + 1;
  const endRow = Math.min(totalCount, (page + 1) * pageSize);

  const renderSortIcon = (field: SortField) => {
    if (sortBy !== field) return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
    );
  };

  if (isLoading && entries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        Loading records...
      </div>
    );
  }

  if (!isLoading && entries.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
      {/* Desktop / Tablet Table */}
      <div className="hidden overflow-x-auto sm:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-600 uppercase dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSortChange('entry_date')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  Date {renderSortIcon('entry_date')}
                </button>
              </th>
              {showVehicleColumn && <th className="px-4 py-3">Vehicle</th>}
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSortChange('company_name')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  Company {renderSortIcon('company_name')}
                </button>
              </th>
              <th className="px-4 py-3">Party</th>
              <th className="px-4 py-3">Shift / Hours</th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => onSortChange('operator_name')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                >
                  Operator {renderSortIcon('operator_name')}
                </button>
              </th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry) => (
              <tr
                key={entry.id}
                className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
              >
                <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-900 dark:text-slate-100">
                  {formatDisplayDate(entry.entry_date)}
                </td>
                {showVehicleColumn && (
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                      {entry.vehicle_name}
                    </span>
                  </td>
                )}
                <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                  {entry.company_name}
                </td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                  {entry.party_name || '—'}
                </td>
                <td className="px-4 py-3 whitespace-nowrap font-medium text-slate-900 dark:text-slate-100">
                  {entry.shift} {entry.entry_type === 'hours' ? 'Hrs' : 'Shift'}
                </td>
                <td className="px-4 py-3 text-slate-800 dark:text-slate-200">
                  {entry.operator_name}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(entry)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-blue-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-blue-400"
                      title="Edit entry"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(entry)}
                      className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      title="Delete entry"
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

      {/* Mobile Cards */}
      <div className="divide-y divide-slate-100 sm:hidden dark:divide-slate-800">
        {entries.map((entry) => (
          <div key={entry.id} className="space-y-2 p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {formatDisplayDate(entry.entry_date)}
                </span>
                {showVehicleColumn && (
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                    {entry.vehicle_name}
                  </span>
                )}
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                {entry.shift} {entry.entry_type === 'hours' ? 'Hrs' : 'Shift'}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-1 text-sm">
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400">Company: </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {entry.company_name}
                </span>
              </div>
              {entry.party_name && (
                <div>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Party: </span>
                  <span className="text-slate-700 dark:text-slate-300">{entry.party_name}</span>
                </div>
              )}
              <div>
                <span className="text-xs text-slate-500 dark:text-slate-400">Operator: </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {entry.operator_name}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => onEdit(entry)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete(entry)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination Footer */}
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
    </div>
  );
};
