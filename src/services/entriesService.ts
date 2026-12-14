import { supabase } from '../lib/supabase';
import type {
  AutocompleteOptions,
  DailyEntry,
  DailyEntryInput,
  EntryUnitType,
  SearchEntriesParams,
  SearchEntriesResult,
  VehicleCount,
} from '../types/database';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export async function fetchVehicleCounts(): Promise<VehicleCount[]> {
  const client = requireClient();
  const { data, error } = await client.rpc('get_vehicle_entry_counts');
  if (error) throw error;
  return (data ?? []).map((row: Record<string, unknown>) => ({
    vehicle_id: String(row.vehicle_id),
    vehicle_name: String(row.vehicle_name),
    display_order: Number(row.display_order ?? 0),
    entry_count: Number(row.entry_count ?? 0),
  }));
}

export async function createVehicle(vehicleName: string, nextOrder: number): Promise<void> {
  const client = requireClient();
  const trimmed = vehicleName.trim();
  if (!trimmed) {
    throw new Error('Vehicle name is required.');
  }
  const { error } = await client.from('vehicles').insert({
    vehicle_name: trimmed,
    display_order: nextOrder,
  });
  if (error) {
    if (error.code === '23505') {
      throw new Error(`Vehicle "${trimmed}" already exists.`);
    }
    throw new Error(error.message || 'Failed to add vehicle.');
  }
}

export async function fetchAutocompleteOptions(): Promise<AutocompleteOptions> {
  const client = requireClient();
  const [companiesRes, partiesRes, operatorsRes] = await Promise.all([
    client.from('companies').select('company_name').order('company_name', { ascending: true }).limit(250),
    client.from('parties').select('party_name').order('party_name', { ascending: true }).limit(250),
    client.from('operators').select('operator_name').order('operator_name', { ascending: true }).limit(250),
  ]);

  if (companiesRes.error) throw companiesRes.error;
  if (partiesRes.error) throw partiesRes.error;
  if (operatorsRes.error) throw operatorsRes.error;

  return {
    companies: (companiesRes.data ?? []).map((r) => r.company_name),
    parties: (partiesRes.data ?? []).map((r) => r.party_name),
    operators: (operatorsRes.data ?? []).map((r) => r.operator_name),
  };
}

export async function searchDailyEntries(
  params: SearchEntriesParams = {}
): Promise<SearchEntriesResult> {
  const client = requireClient();
  const {
    searchQuery = '',
    vehicleId = null,
    filterDate = null,
    sortBy = 'entry_date',
    sortDir = 'desc',
    limit = 50,
    offset = 0,
  } = params;

  const { data, error } = await client.rpc('search_daily_entries', {
    search_query: searchQuery,
    filter_vehicle_id: vehicleId || null,
    filter_date: filterDate || null,
    sort_by: sortBy,
    sort_dir: sortDir,
    page_limit: limit,
    page_offset: offset,
  });

  if (error) throw error;

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const totalCount = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;

  const entries: DailyEntry[] = rows.map((r) => ({
    id: String(r.id),
    vehicle_id: String(r.vehicle_id),
    vehicle_name: String(r.vehicle_name),
    entry_date: String(r.entry_date),
    company_name: String(r.company_name),
    party_name: String(r.party_name ?? ''),
    entry_type: r.entry_type === 'hours' ? ('hours' as EntryUnitType) : 'shift',
    shift: Number(r.shift),
    operator_name: String(r.operator_name),
    created_at: String(r.created_at),
    updated_at: String(r.updated_at),
  }));

  return { entries, totalCount };
}

export async function createDailyEntry(
  input: DailyEntryInput,
  clientRequestId?: string
): Promise<void> {
  const client = requireClient();
  const payload = {
    vehicle_id: input.vehicle_id,
    entry_date: input.entry_date,
    company_name: input.company_name.trim(),
    party_name: input.party_name.trim(),
    entry_type: input.entry_type,
    shift: input.shift,
    operator_name: input.operator_name.trim(),
    ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
  };

  const { error } = await client.from('daily_entries').insert(payload);
  if (error) {
    // Ignore duplicate idempotency key error if user double-submitted the exact same request
    if (error.code === '23505' && clientRequestId) {
      return;
    }
    throw error;
  }
}

export async function updateDailyEntry(id: string, input: DailyEntryInput): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('daily_entries')
    .update({
      vehicle_id: input.vehicle_id,
      entry_date: input.entry_date,
      company_name: input.company_name.trim(),
      party_name: input.party_name.trim(),
      entry_type: input.entry_type,
      shift: input.shift,
      operator_name: input.operator_name.trim(),
    })
    .eq('id', id);

  if (error) throw error;
}

export async function deleteDailyEntry(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('daily_entries').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchAllMatchingEntriesForExport(
  params: Omit<SearchEntriesParams, 'limit' | 'offset'>
): Promise<DailyEntry[]> {
  const all: DailyEntry[] = [];
  const pageSize = 500;
  let offset = 0;

  while (true) {
    const { entries, totalCount } = await searchDailyEntries({
      ...params,
      limit: pageSize,
      offset,
    });
    all.push(...entries);
    if (all.length >= totalCount || entries.length < pageSize) {
      break;
    }
    offset += pageSize;
  }

  return all;
}
