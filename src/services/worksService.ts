import { supabase } from '../lib/supabase';
import type {
  EntryUnitType,
  OtherWorkEntry,
  OtherWorkInput,
  OwnerWorkEntry,
  OwnerWorkInput,
} from '../types/database';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured.');
  }
  return supabase;
}

export async function searchOwnerWorks(params: {
  searchQuery?: string;
  filterDate?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<{ entries: OwnerWorkEntry[]; totalCount: number }> {
  const client = requireClient();
  const { searchQuery = '', filterDate = null, limit = 25, offset = 0 } = params;

  const { data, error } = await client.rpc('search_owner_works', {
    search_query: searchQuery,
    filter_date: filterDate || null,
    page_limit: limit,
    page_offset: offset,
  });

  if (error) throw new Error(error.message || 'Failed to load owner works.');

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const totalCount = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;

  return {
    totalCount,
    entries: rows.map((r) => ({
      id: String(r.id),
      entry_date: String(r.entry_date),
      tonne: Number(r.tonne),
      company_name: String(r.company_name),
      entry_type: r.entry_type === 'hours' ? ('hours' as EntryUnitType) : 'shift',
      shift: Number(r.shift),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    })),
  };
}

export async function createOwnerWork(
  input: OwnerWorkInput,
  clientRequestId?: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('owner_works').insert({
    entry_date: input.entry_date,
    tonne: input.tonne,
    company_name: input.company_name.trim(),
    entry_type: input.entry_type,
    shift: input.shift,
    ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
  });
  if (error) {
    if (error.code === '23505' && clientRequestId) return;
    throw new Error(error.message || 'Failed to save owner work.');
  }
}

export async function updateOwnerWork(id: string, input: OwnerWorkInput): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('owner_works')
    .update({
      entry_date: input.entry_date,
      tonne: input.tonne,
      company_name: input.company_name.trim(),
      entry_type: input.entry_type,
      shift: input.shift,
    })
    .eq('id', id);
  if (error) throw new Error(error.message || 'Failed to update owner work.');
}

export async function deleteOwnerWork(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('owner_works').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Failed to delete owner work.');
}

export async function searchOtherWorks(params: {
  searchQuery?: string;
  filterDate?: string | null;
  limit?: number;
  offset?: number;
} = {}): Promise<{ entries: OtherWorkEntry[]; totalCount: number }> {
  const client = requireClient();
  const { searchQuery = '', filterDate = null, limit = 25, offset = 0 } = params;

  const { data, error } = await client.rpc('search_other_works', {
    search_query: searchQuery,
    filter_date: filterDate || null,
    page_limit: limit,
    page_offset: offset,
  });

  if (error) throw new Error(error.message || 'Failed to load other works.');

  const rows = (data ?? []) as Array<Record<string, unknown>>;
  const totalCount = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;

  return {
    totalCount,
    entries: rows.map((r) => ({
      id: String(r.id),
      entry_date: String(r.entry_date),
      party_name: String(r.party_name),
      company_name: String(r.company_name),
      vehicle_name: String(r.vehicle_name),
      entry_type: r.entry_type === 'hours' ? ('hours' as EntryUnitType) : 'shift',
      shift: Number(r.shift),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    })),
  };
}

export async function createOtherWork(
  input: OtherWorkInput,
  clientRequestId?: string
): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('other_works').insert({
    entry_date: input.entry_date,
    party_name: input.party_name.trim(),
    company_name: input.company_name.trim(),
    vehicle_name: input.vehicle_name.trim(),
    entry_type: input.entry_type,
    shift: input.shift,
    ...(clientRequestId ? { client_request_id: clientRequestId } : {}),
  });
  if (error) {
    if (error.code === '23505' && clientRequestId) return;
    throw new Error(error.message || 'Failed to save other work.');
  }
}

export async function updateOtherWork(id: string, input: OtherWorkInput): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('other_works')
    .update({
      entry_date: input.entry_date,
      party_name: input.party_name.trim(),
      company_name: input.company_name.trim(),
      vehicle_name: input.vehicle_name.trim(),
      entry_type: input.entry_type,
      shift: input.shift,
    })
    .eq('id', id);
  if (error) throw new Error(error.message || 'Failed to update other work.');
}

export async function deleteOtherWork(id: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('other_works').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Failed to delete other work.');
}
