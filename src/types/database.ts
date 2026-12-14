export const DEFAULT_VEHICLE_NAMES = [
  'Liugong 1',
  'Liugong 2',
  'Voltas 5',
  'Tailift',
  'Baoli',
] as const;

export type EntryUnitType = 'shift' | 'hours';

export interface VehicleCount {
  vehicle_id: string;
  vehicle_name: string;
  display_order: number;
  entry_count: number;
}

export interface DailyEntry {
  id: string;
  vehicle_id: string;
  vehicle_name: string;
  entry_date: string; // YYYY-MM-DD
  company_name: string;
  party_name: string;
  entry_type: EntryUnitType;
  shift: number;
  operator_name: string;
  created_at: string;
  updated_at: string;
}

export interface DailyEntryInput {
  vehicle_id: string;
  entry_date: string; // YYYY-MM-DD
  company_name: string;
  party_name: string;
  entry_type: EntryUnitType;
  shift: number;
  operator_name: string;
}

export type SortField = 'entry_date' | 'company_name' | 'operator_name';
export type SortDirection = 'asc' | 'desc';

export interface SearchEntriesParams {
  searchQuery?: string;
  vehicleId?: string | null;
  filterDate?: string | null;
  sortBy?: SortField;
  sortDir?: SortDirection;
  limit?: number;
  offset?: number;
}

export interface SearchEntriesResult {
  entries: DailyEntry[];
  totalCount: number;
}

export interface AutocompleteOptions {
  companies: string[];
  parties: string[];
  operators: string[];
}

export interface OwnerWorkEntry {
  id: string;
  entry_date: string;
  tonne: number;
  company_name: string;
  entry_type: EntryUnitType;
  shift: number;
  created_at: string;
  updated_at: string;
}

export interface OwnerWorkInput {
  entry_date: string;
  tonne: number;
  company_name: string;
  entry_type: EntryUnitType;
  shift: number;
}

export interface OtherWorkEntry {
  id: string;
  entry_date: string;
  party_name: string;
  company_name: string;
  vehicle_name: string;
  entry_type: EntryUnitType;
  shift: number;
  created_at: string;
  updated_at: string;
}

export interface OtherWorkInput {
  entry_date: string;
  party_name: string;
  company_name: string;
  vehicle_name: string;
  entry_type: EntryUnitType;
  shift: number;
}
