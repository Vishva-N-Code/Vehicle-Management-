import React from 'react';
import { ArrowLeft, Calendar, Download, Plus, Search, X } from 'lucide-react';
import type { DailyEntry, SortDirection, SortField, VehicleCount } from '../types/database';
import { EntriesTable } from './EntriesTable';

interface VehicleHistoryViewProps {
  vehicle: VehicleCount;
  entries: DailyEntry[];
  totalCount: number;
  page: number;
  pageSize: number;
  isLoading: boolean;
  vehicleSearch: string;
  filterDate: string;
  sortBy: SortField;
  sortDir: SortDirection;
  onBack: () => void;
  onAddEntry: () => void;
  onExportCSV: () => void;
  onVehicleSearchChange: (val: string) => void;
  onFilterDateChange: (val: string) => void;
  onSortChange: (field: SortField) => void;
  onPageChange: (nextPage: number) => void;
  onEdit: (entry: DailyEntry) => void;
  onDelete: (entry: DailyEntry) => void;
}

export const VehicleHistoryView: React.FC<VehicleHistoryViewProps> = ({
  vehicle,
  entries,
  totalCount,
  page,
  pageSize,
  isLoading,
  vehicleSearch,
  filterDate,
  sortBy,
  sortDir,
  onBack,
  onAddEntry,
  onExportCSV,
  onVehicleSearchChange,
  onFilterDateChange,
  onSortChange,
  onPageChange,
  onEdit,
  onDelete,
}) => {
  return (
    <section className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </button>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase sm:text-xl dark:text-slate-100">
              {vehicle.vehicle_name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {vehicle.entry_count} total {vehicle.entry_count === 1 ? 'entry' : 'entries'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportCSV}
            disabled={totalCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onAddEntry}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-xs hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={vehicleSearch}
            onChange={(e) => onVehicleSearchChange(e.target.value)}
            placeholder={`Search within ${vehicle.vehicle_name} (company, party, operator, date)...`}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-9 pl-9 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          />
          {vehicleSearch && (
            <button
              type="button"
              onClick={() => onVehicleSearchChange('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              aria-label="Filter by date"
              value={filterDate}
              onChange={(e) => onFilterDateChange(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 shadow-xs focus:border-blue-600 focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          {filterDate && (
            <button
              type="button"
              onClick={() => onFilterDateChange('')}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Records Table / Cards */}
      <EntriesTable
        entries={entries}
        totalCount={totalCount}
        page={page}
        pageSize={pageSize}
        isLoading={isLoading}
        showVehicleColumn={false}
        sortBy={sortBy}
        sortDir={sortDir}
        onSortChange={onSortChange}
        onPageChange={onPageChange}
        onEdit={onEdit}
        onDelete={onDelete}
        emptyMessage={`No entries found for ${vehicle.vehicle_name}.`}
      />
    </section>
  );
};
