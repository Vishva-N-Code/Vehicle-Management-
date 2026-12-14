import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Download,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { AddVehicleModal } from './components/AddVehicleModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { EntriesTable } from './components/EntriesTable';
import { EntryFormModal } from './components/EntryFormModal';
import { OtherWorkModal } from './components/OtherWorkModal';
import { OwnerWorkModal } from './components/OwnerWorkModal';
import { SetupRequiredScreen } from './components/SetupRequiredScreen';
import { VehicleHistoryView } from './components/VehicleHistoryView';
import { OtherWorksPanel, OwnerWorksPanel } from './components/WorksSection';
import { isSupabaseConfigured } from './lib/supabase';
import {
  createDailyEntry,
  createVehicle,
  deleteDailyEntry,
  fetchAllMatchingEntriesForExport,
  fetchAutocompleteOptions,
  fetchVehicleCounts,
  searchDailyEntries,
  updateDailyEntry,
} from './services/entriesService';
import {
  createOtherWork,
  createOwnerWork,
  deleteOtherWork,
  deleteOwnerWork,
  searchOtherWorks,
  searchOwnerWorks,
  updateOtherWork,
  updateOwnerWork,
} from './services/worksService';
import type {
  AutocompleteOptions,
  DailyEntry,
  DailyEntryInput,
  OtherWorkEntry,
  OtherWorkInput,
  OwnerWorkEntry,
  OwnerWorkInput,
  SortDirection,
  SortField,
  VehicleCount,
} from './types/database';
import {
  downloadEntriesCSV,
  downloadOtherWorksCSV,
  downloadOwnerWorksCSV,
} from './utils/csv';
import { formatHeaderDate } from './utils/date';

const PAGE_SIZE = 15;

function mergeUniqueOption(list: string[], value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return list;
  if (list.some((item) => item.toLowerCase() === trimmed.toLowerCase())) return list;
  return [...list, trimmed].sort((a, b) => a.localeCompare(b));
}

export function App() {
  // Theme (UI preference only; Light by default)
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      window.localStorage.setItem('theme', 'dark');
    } else {
      root.classList.remove('dark');
      window.localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Core data state
  const [vehicles, setVehicles] = useState<VehicleCount[]>([]);
  const [autocomplete, setAutocomplete] = useState<AutocompleteOptions>({
    companies: [],
    parties: [],
    operators: [],
  });
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  // Navigation & Filters
  const [activeTab, setActiveTab] = useState<'vehicles' | 'owner' | 'other'>('vehicles');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const [globalSearchInput, setGlobalSearchInput] = useState('');
  const [debouncedGlobalSearch, setDebouncedGlobalSearch] = useState('');
  const [vehicleSearchInput, setVehicleSearchInput] = useState('');
  const [debouncedVehicleSearch, setDebouncedVehicleSearch] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('entry_date');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [page, setPage] = useState(0);

  // Owner Work & Other Works state
  const [ownerWorks, setOwnerWorks] = useState<OwnerWorkEntry[]>([]);
  const [ownerWorksTotal, setOwnerWorksTotal] = useState(0);
  const [ownerPage, setOwnerPage] = useState(0);
  const [ownerModalOpen, setOwnerModalOpen] = useState(false);
  const [editingOwnerWork, setEditingOwnerWork] = useState<OwnerWorkEntry | null>(null);

  const [otherWorks, setOtherWorks] = useState<OtherWorkEntry[]>([]);
  const [otherWorksTotal, setOtherWorksTotal] = useState(0);
  const [otherPage, setOtherPage] = useState(0);
  const [otherModalOpen, setOtherModalOpen] = useState(false);
  const [editingOtherWork, setEditingOtherWork] = useState<OtherWorkEntry | null>(null);

  // Modals & Notifications
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formDefaultVehicleId, setFormDefaultVehicleId] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<DailyEntry | null>(null);
  const [deletingEntry, setDeletingEntry] = useState<DailyEntry | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  // Debounce search inputs for fast, minimal API calls
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedGlobalSearch(globalSearchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [globalSearchInput]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedVehicleSearch(vehicleSearchInput.trim());
      setPage(0);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [vehicleSearchInput]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.vehicle_id === selectedVehicleId) || null,
    [vehicles, selectedVehicleId]
  );

  const activeSearchQuery = selectedVehicleId ? debouncedVehicleSearch : debouncedGlobalSearch;

  const loadMetadata = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    try {
      const [vehicleCounts, options] = await Promise.all([
        fetchVehicleCounts(),
        fetchAutocompleteOptions(),
      ]);
      setVehicles(vehicleCounts);
      setAutocomplete(options);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load vehicles.');
    }
  }, []);

  const loadEntries = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setIsLoading(true);
    setDataError(null);
    try {
      const result = await searchDailyEntries({
        searchQuery: activeSearchQuery,
        vehicleId: selectedVehicleId,
        filterDate: selectedVehicleId ? filterDate || null : null,
        sortBy,
        sortDir,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      });
      setEntries(result.entries);
      setTotalCount(result.totalCount);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load entries.');
    } finally {
      setIsLoading(false);
    }
  }, [activeSearchQuery, selectedVehicleId, filterDate, sortBy, sortDir, page]);

  useEffect(() => {
    void loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const loadOwnerWorks = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setIsLoading(true);
    try {
      const res = await searchOwnerWorks({
        searchQuery: debouncedGlobalSearch,
        limit: PAGE_SIZE,
        offset: ownerPage * PAGE_SIZE,
      });
      setOwnerWorks(res.entries);
      setOwnerWorksTotal(res.totalCount);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load owner works.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedGlobalSearch, ownerPage]);

  const loadOtherWorks = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setIsLoading(true);
    try {
      const res = await searchOtherWorks({
        searchQuery: debouncedGlobalSearch,
        limit: PAGE_SIZE,
        offset: otherPage * PAGE_SIZE,
      });
      setOtherWorks(res.entries);
      setOtherWorksTotal(res.totalCount);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to load other works.');
    } finally {
      setIsLoading(false);
    }
  }, [debouncedGlobalSearch, otherPage]);

  useEffect(() => {
    if (activeTab === 'owner') void loadOwnerWorks();
  }, [activeTab, loadOwnerWorks]);

  useEffect(() => {
    if (activeTab === 'other') void loadOtherWorks();
  }, [activeTab, loadOtherWorks]);

  const handleSortChange = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir(field === 'entry_date' ? 'desc' : 'asc');
    }
    setPage(0);
  };

  const openAddModal = (vehicleId?: string | null) => {
    setEditingEntry(null);
    setFormDefaultVehicleId(vehicleId ?? selectedVehicleId ?? vehicles[0]?.vehicle_id ?? null);
    setFormOpen(true);
  };

  const openEditModal = (entry: DailyEntry) => {
    setEditingEntry(entry);
    setFormDefaultVehicleId(entry.vehicle_id);
    setFormOpen(true);
  };

  const handleSaveEntry = async (
    input: DailyEntryInput,
    options: { addAnother: boolean; editingId?: string; clientRequestId: string }
  ) => {
    if (options.editingId) {
      await updateDailyEntry(options.editingId, input);
      if (editingEntry && editingEntry.vehicle_id !== input.vehicle_id) {
        setVehicles((prev) =>
          prev.map((v) => {
            if (v.vehicle_id === editingEntry.vehicle_id) {
              return { ...v, entry_count: Math.max(0, v.entry_count - 1) };
            }
            if (v.vehicle_id === input.vehicle_id) {
              return { ...v, entry_count: v.entry_count + 1 };
            }
            return v;
          })
        );
      }
      setFormOpen(false);
      setEditingEntry(null);
      showToast('Entry updated successfully.');
    } else {
      await createDailyEntry(input, options.clientRequestId);
      setVehicles((prev) =>
        prev.map((v) =>
          v.vehicle_id === input.vehicle_id ? { ...v, entry_count: v.entry_count + 1 } : v
        )
      );
      if (!options.addAnother) {
        setFormOpen(false);
      }
      showToast('Entry saved successfully.');
    }

    setAutocomplete((prev) => ({
      companies: mergeUniqueOption(prev.companies, input.company_name),
      parties: mergeUniqueOption(prev.parties, input.party_name),
      operators: mergeUniqueOption(prev.operators, input.operator_name),
    }));

    await loadEntries();
  };

  const handleAddVehicle = async (vehicleName: string) => {
    const maxOrder = vehicles.reduce((max, v) => Math.max(max, v.display_order), 0);
    await createVehicle(vehicleName, maxOrder + 1);
    showToast(`Vehicle "${vehicleName}" added.`);
    await loadMetadata();
  };

  const handleSaveOwnerWork = async (
    input: OwnerWorkInput,
    options: { addAnother: boolean; editingId?: string; clientRequestId: string }
  ) => {
    if (options.editingId) {
      await updateOwnerWork(options.editingId, input);
      setOwnerModalOpen(false);
      setEditingOwnerWork(null);
      showToast('Owner work updated.');
    } else {
      await createOwnerWork(input, options.clientRequestId);
      if (!options.addAnother) setOwnerModalOpen(false);
      showToast('Owner work saved.');
    }
    setAutocomplete((prev) => ({
      ...prev,
      companies: mergeUniqueOption(prev.companies, input.company_name),
    }));
    await loadOwnerWorks();
  };

  const handleDeleteOwnerWork = async (entry: OwnerWorkEntry) => {
    if (!window.confirm(`Delete Owner Work (${entry.company_name} - ${entry.tonne}T)?`)) return;
    try {
      await deleteOwnerWork(entry.id);
      showToast('Owner work deleted.');
      await loadOwnerWorks();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete owner work.');
    }
  };

  const handleSaveOtherWork = async (
    input: OtherWorkInput,
    options: { addAnother: boolean; editingId?: string; clientRequestId: string }
  ) => {
    if (options.editingId) {
      await updateOtherWork(options.editingId, input);
      setOtherModalOpen(false);
      setEditingOtherWork(null);
      showToast('Other work updated.');
    } else {
      await createOtherWork(input, options.clientRequestId);
      if (!options.addAnother) setOtherModalOpen(false);
      showToast('Other work saved.');
    }
    setAutocomplete((prev) => ({
      ...prev,
      companies: mergeUniqueOption(prev.companies, input.company_name),
      parties: mergeUniqueOption(prev.parties, input.party_name),
    }));
    await loadOtherWorks();
  };

  const handleDeleteOtherWork = async (entry: OtherWorkEntry) => {
    if (!window.confirm(`Delete Other Work (${entry.party_name} - ${entry.vehicle_name})?`)) return;
    try {
      await deleteOtherWork(entry.id);
      showToast('Other work deleted.');
      await loadOtherWorks();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete other work.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingEntry) return;
    setIsDeleting(true);
    try {
      await deleteDailyEntry(deletingEntry.id);
      const deletedVehicleId = deletingEntry.vehicle_id;
      setDeletingEntry(null);
      setVehicles((prev) =>
        prev.map((v) =>
          v.vehicle_id === deletedVehicleId
            ? { ...v, entry_count: Math.max(0, v.entry_count - 1) }
            : v
        )
      );
      showToast('Entry deleted.');
      await loadEntries();
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to delete entry.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      const allMatching = await fetchAllMatchingEntriesForExport({
        searchQuery: activeSearchQuery,
        vehicleId: selectedVehicleId,
        filterDate: selectedVehicleId ? filterDate || null : null,
        sortBy,
        sortDir,
      });
      const prefix = selectedVehicle
        ? selectedVehicle.vehicle_name.toLowerCase().replace(/\s+/g, '-')
        : 'all-vehicle-entries';
      downloadEntriesCSV(allMatching, prefix);
      showToast(`Exported ${allMatching.length} records to CSV.`);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Failed to export CSV.');
    }
  };

  if (!isSupabaseConfigured) {
    return <SetupRequiredScreen />;
  }

  const isGlobalSearchActive = !selectedVehicleId && debouncedGlobalSearch.length > 0;
  const totalAllEntries = vehicles.reduce((sum, v) => sum + v.entry_count, 0);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/95">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Title & Date */}
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedVehicleId(null);
                  setVehicleSearchInput('');
                  setFilterDate('');
                  setPage(0);
                }}
                className="flex items-center gap-2.5 text-left"
              >
                <img
                  src="/logo.png"
                  alt="Om Saravana Cranes logo"
                  className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5 shadow-xs dark:border-slate-700"
                />
                <div>
                  <h1 className="text-base leading-tight font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                    Vehicle Daily Entry Management
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatHeaderDate()}
                  </p>
                </div>
              </button>

              {/* Mobile utility buttons */}
              <div className="flex items-center gap-1.5 lg:hidden">
                <button
                  type="button"
                  onClick={() => setDarkMode((prev) => !prev)}
                  className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  aria-label="Toggle theme"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Search Bar & Primary Actions */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 sm:w-72 lg:w-80">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  aria-label="Universal search"
                  value={globalSearchInput}
                  onChange={(e) => {
                    setGlobalSearchInput(e.target.value);
                    if (selectedVehicleId) {
                      setSelectedVehicleId(null);
                    }
                  }}
                  placeholder="Search vehicle, date, company, party, operator..."
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-600/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                />
                {globalSearchInput && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearchInput('')}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    aria-label="Clear universal search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAddVehicleOpen(true)}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700 sm:flex-none"
                >
                  <Plus className="h-4 w-4" />
                  Add Vehicle
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportCSV()}
                  disabled={totalCount === 0}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  title="Export CSV"
                >
                  <Download className="h-4 w-4" />
                  <span className="hidden sm:inline">Export</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDarkMode((prev) => !prev)}
                  className="hidden rounded-xl border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50 lg:inline-flex dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  aria-label="Toggle theme"
                  title="Toggle light/dark mode"
                >
                  {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        {/* Section Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveTab('vehicles');
              setSelectedVehicleId(null);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'vehicles'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Vehicles ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('owner');
              setSelectedVehicleId(null);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'owner'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Owner Work
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('other');
              setSelectedVehicleId(null);
            }}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
              activeTab === 'other'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            Other Works
          </button>
        </div>

        {dataError && (
          <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => setDataError(null)}
              className="rounded p-1 hover:bg-rose-100 dark:hover:bg-rose-900/40"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {activeTab === 'owner' ? (
          <OwnerWorksPanel
            entries={ownerWorks}
            totalCount={ownerWorksTotal}
            page={ownerPage}
            pageSize={PAGE_SIZE}
            isLoading={isLoading}
            onAdd={() => {
              setEditingOwnerWork(null);
              setOwnerModalOpen(true);
            }}
            onEdit={(entry) => {
              setEditingOwnerWork(entry);
              setOwnerModalOpen(true);
            }}
            onDelete={(entry) => void handleDeleteOwnerWork(entry)}
            onExport={() => {
              downloadOwnerWorksCSV(ownerWorks);
              showToast(`Exported ${ownerWorks.length} owner work records.`);
            }}
            onPageChange={setOwnerPage}
          />
        ) : activeTab === 'other' ? (
          <OtherWorksPanel
            entries={otherWorks}
            totalCount={otherWorksTotal}
            page={otherPage}
            pageSize={PAGE_SIZE}
            isLoading={isLoading}
            onAdd={() => {
              setEditingOtherWork(null);
              setOtherModalOpen(true);
            }}
            onEdit={(entry) => {
              setEditingOtherWork(entry);
              setOtherModalOpen(true);
            }}
            onDelete={(entry) => void handleDeleteOtherWork(entry)}
            onExport={() => {
              downloadOtherWorksCSV(otherWorks);
              showToast(`Exported ${otherWorks.length} other work records.`);
            }}
            onPageChange={setOtherPage}
          />
        ) : selectedVehicle ? (
          <VehicleHistoryView
            vehicle={selectedVehicle}
            entries={entries}
            totalCount={totalCount}
            page={page}
            pageSize={PAGE_SIZE}
            isLoading={isLoading}
            vehicleSearch={vehicleSearchInput}
            filterDate={filterDate}
            sortBy={sortBy}
            sortDir={sortDir}
            onBack={() => {
              setSelectedVehicleId(null);
              setVehicleSearchInput('');
              setFilterDate('');
              setPage(0);
            }}
            onAddEntry={() => openAddModal(selectedVehicle.vehicle_id)}
            onExportCSV={() => void handleExportCSV()}
            onVehicleSearchChange={setVehicleSearchInput}
            onFilterDateChange={(val) => {
              setFilterDate(val);
              setPage(0);
            }}
            onSortChange={handleSortChange}
            onPageChange={setPage}
            onEdit={openEditModal}
            onDelete={setDeletingEntry}
          />
        ) : isGlobalSearchActive ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                  Search Results
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Matching &ldquo;{debouncedGlobalSearch}&rdquo; across all vehicles ({totalCount}{' '}
                  {totalCount === 1 ? 'record' : 'records'})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGlobalSearchInput('')}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                Clear Search
              </button>
            </div>

            <EntriesTable
              entries={entries}
              totalCount={totalCount}
              page={page}
              pageSize={PAGE_SIZE}
              isLoading={isLoading}
              showVehicleColumn
              sortBy={sortBy}
              sortDir={sortDir}
              onSortChange={handleSortChange}
              onPageChange={setPage}
              onEdit={openEditModal}
              onDelete={setDeletingEntry}
              emptyMessage={`No records matched "${debouncedGlobalSearch}".`}
            />
          </section>
        ) : (
          <>
            {/* Vehicle List */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Vehicles ({vehicles.length})
                </h2>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Total Entries: <strong className="text-slate-900 dark:text-slate-100">{totalAllEntries}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                {vehicles.map((vehicle) => (
                  <div
                    key={vehicle.vehicle_id}
                    className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition-all hover:border-blue-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVehicleId(vehicle.vehicle_id);
                        setPage(0);
                      }}
                      className="flex w-full items-start justify-between text-left"
                    >
                      <div>
                        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
                          {vehicle.vehicle_name}
                        </h3>
                        <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-slate-200">
                          {vehicle.entry_count}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {vehicle.entry_count === 1 ? 'Total Entry' : 'Total Entries'}
                        </p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
                    </button>

                    <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedVehicleId(vehicle.vehicle_id);
                          setPage(0);
                        }}
                        className="flex-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        Records
                      </button>
                      <button
                        type="button"
                        onClick={() => openAddModal(vehicle.vehicle_id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Entry
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Recent Entries */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
                  Recent Daily Entries
                </h2>
              </div>

              <EntriesTable
                entries={entries}
                totalCount={totalCount}
                page={page}
                pageSize={PAGE_SIZE}
                isLoading={isLoading}
                showVehicleColumn
                sortBy={sortBy}
                sortDir={sortDir}
                onSortChange={handleSortChange}
                onPageChange={setPage}
                onEdit={openEditModal}
                onDelete={setDeletingEntry}
                emptyMessage="No daily entries recorded yet. Click Add Entry to create the first record."
              />
            </section>
          </>
        )}
      </main>

      {/* Add Vehicle Modal */}
      <AddVehicleModal
        isOpen={addVehicleOpen}
        onClose={() => setAddVehicleOpen(false)}
        onSave={handleAddVehicle}
      />

      {/* Add / Edit Entry Modal */}
      <EntryFormModal
        isOpen={formOpen}
        vehicles={vehicles}
        autocomplete={autocomplete}
        defaultVehicleId={formDefaultVehicleId}
        editingEntry={editingEntry}
        onClose={() => {
          setFormOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
      />

      {/* Owner Work Modal */}
      <OwnerWorkModal
        isOpen={ownerModalOpen}
        companies={autocomplete.companies}
        editingEntry={editingOwnerWork}
        onClose={() => {
          setOwnerModalOpen(false);
          setEditingOwnerWork(null);
        }}
        onSave={handleSaveOwnerWork}
      />

      {/* Other Work Modal */}
      <OtherWorkModal
        isOpen={otherModalOpen}
        parties={autocomplete.parties}
        companies={autocomplete.companies}
        vehicleSuggestions={[
          ...new Set([
            ...otherWorks.map((o) => o.vehicle_name),
            ...vehicles.map((v) => v.vehicle_name),
          ]),
        ]}
        editingEntry={editingOtherWork}
        onClose={() => {
          setOtherModalOpen(false);
          setEditingOtherWork(null);
        }}
        onSave={handleSaveOtherWork}
      />

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        entry={deletingEntry}
        isDeleting={isDeleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeletingEntry(null)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-medium text-white shadow-lg dark:bg-emerald-600"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400 dark:text-white" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
