-- Vehicle Daily Entry Management System
-- Initial PostgreSQL / Supabase Schema, Indexes, Triggers, RLS, and Search RPC

create extension if not exists pg_trgm;

-- 1. Core Lookup Tables
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  vehicle_name text not null unique,
  display_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.operators (
  id uuid primary key default gen_random_uuid(),
  operator_name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  company_name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.parties (
  id uuid primary key default gen_random_uuid(),
  party_name text not null unique,
  created_at timestamptz not null default now()
);

-- 2. Daily Entries Table
-- Note: Multiple entries for the same vehicle, date, or operator are explicitly allowed.
-- client_request_id is only used for idempotency against accidental double-clicks/retries.
create table if not exists public.daily_entries (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  entry_date date not null,
  company_name text not null check (char_length(trim(company_name)) > 0),
  party_name text not null default '',
  entry_type text not null default 'shift' check (entry_type in ('shift', 'hours')),
  shift numeric(6, 2) not null check (shift >= 0),
  operator_name text not null check (char_length(trim(operator_name)) > 0),
  client_request_id uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Ensure entry_type column exists if migrating an existing table
alter table public.daily_entries
  add column if not exists entry_type text not null default 'shift' check (entry_type in ('shift', 'hours'));

-- 3. Seed Required Vehicles
insert into public.vehicles (vehicle_name, display_order)
values
  ('Liugong 1', 1),
  ('Liugong 2', 2),
  ('Voltas 5', 3),
  ('Tailift', 4),
  ('Baoli', 5)
on conflict (vehicle_name) do update
  set display_order = excluded.display_order;

-- 4. Performance & Search Indexes
create index if not exists idx_daily_entries_date_desc
  on public.daily_entries (entry_date desc, created_at desc);

create index if not exists idx_daily_entries_vehicle_date
  on public.daily_entries (vehicle_id, entry_date desc, created_at desc);

create index if not exists idx_daily_entries_company_trgm
  on public.daily_entries using gin (company_name gin_trgm_ops);

create index if not exists idx_daily_entries_party_trgm
  on public.daily_entries using gin (party_name gin_trgm_ops);

create index if not exists idx_daily_entries_operator_trgm
  on public.daily_entries using gin (operator_name gin_trgm_ops);

create index if not exists idx_vehicles_name_trgm
  on public.vehicles using gin (vehicle_name gin_trgm_ops);

-- 5. Triggers for updated_at and Autocomplete Lookup Sync
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_daily_entries_updated_at on public.daily_entries;
create trigger trg_daily_entries_updated_at
  before update on public.daily_entries
  for each row
  execute function public.handle_updated_at();

create or replace function public.sync_entry_lookup_tables()
returns trigger
language plpgsql
as $$
begin
  if trim(new.company_name) <> '' then
    insert into public.companies (company_name)
    values (trim(new.company_name))
    on conflict (company_name) do nothing;
  end if;

  if trim(coalesce(new.party_name, '')) <> '' then
    insert into public.parties (party_name)
    values (trim(new.party_name))
    on conflict (party_name) do nothing;
  end if;

  if trim(new.operator_name) <> '' then
    insert into public.operators (operator_name)
    values (trim(new.operator_name))
    on conflict (operator_name) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_sync_entry_lookup_tables on public.daily_entries;
create trigger trg_sync_entry_lookup_tables
  after insert or update on public.daily_entries
  for each row
  execute function public.sync_entry_lookup_tables();

-- 6. Row Level Security (RLS)
alter table public.vehicles enable row level security;
alter table public.operators enable row level security;
alter table public.companies enable row level security;
alter table public.parties enable row level security;
alter table public.daily_entries enable row level security;

-- Direct access policies (no login required)
drop policy if exists "Authenticated read vehicles" on public.vehicles;
drop policy if exists "Public read vehicles" on public.vehicles;
create policy "Public read vehicles"
  on public.vehicles for select
  to anon, authenticated
  using (true);

drop policy if exists "Public insert vehicles" on public.vehicles;
create policy "Public insert vehicles"
  on public.vehicles for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated read operators" on public.operators;
drop policy if exists "Public read operators" on public.operators;
create policy "Public read operators"
  on public.operators for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated insert operators" on public.operators;
drop policy if exists "Public insert operators" on public.operators;
create policy "Public insert operators"
  on public.operators for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated read companies" on public.companies;
drop policy if exists "Public read companies" on public.companies;
create policy "Public read companies"
  on public.companies for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated insert companies" on public.companies;
drop policy if exists "Public insert companies" on public.companies;
create policy "Public insert companies"
  on public.companies for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated read parties" on public.parties;
drop policy if exists "Public read parties" on public.parties;
create policy "Public read parties"
  on public.parties for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated insert parties" on public.parties;
drop policy if exists "Public insert parties" on public.parties;
create policy "Public insert parties"
  on public.parties for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated read daily_entries" on public.daily_entries;
drop policy if exists "Public read daily_entries" on public.daily_entries;
create policy "Public read daily_entries"
  on public.daily_entries for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated insert daily_entries" on public.daily_entries;
drop policy if exists "Public insert daily_entries" on public.daily_entries;
create policy "Public insert daily_entries"
  on public.daily_entries for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Authenticated update daily_entries" on public.daily_entries;
drop policy if exists "Public update daily_entries" on public.daily_entries;
create policy "Public update daily_entries"
  on public.daily_entries for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated delete daily_entries" on public.daily_entries;
drop policy if exists "Public delete daily_entries" on public.daily_entries;
create policy "Public delete daily_entries"
  on public.daily_entries for delete
  to anon, authenticated
  using (true);

-- 7. Fast Dashboard Counts RPC
create or replace function public.get_vehicle_entry_counts()
returns table (
  vehicle_id uuid,
  vehicle_name text,
  display_order integer,
  entry_count bigint
)
language sql
stable
security invoker
as $$
  select
    v.id as vehicle_id,
    v.vehicle_name,
    v.display_order,
    count(e.id)::bigint as entry_count
  from public.vehicles v
  left join public.daily_entries e on e.vehicle_id = v.id
  group by v.id, v.vehicle_name, v.display_order
  order by v.display_order asc, v.vehicle_name asc;
$$;

-- 8. Universal Multi-Keyword Search RPC with Server-Side Pagination & Sorting
drop function if exists public.search_daily_entries(text, uuid, date, text, text, integer, integer);
create or replace function public.search_daily_entries(
  search_query text default '',
  filter_vehicle_id uuid default null,
  filter_date date default null,
  sort_by text default 'entry_date',
  sort_dir text default 'desc',
  page_limit integer default 50,
  page_offset integer default 0
)
returns table (
  id uuid,
  vehicle_id uuid,
  vehicle_name text,
  entry_date date,
  company_name text,
  party_name text,
  entry_type text,
  shift numeric,
  operator_name text,
  created_at timestamptz,
  updated_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security invoker
as $$
declare
  tokens text[];
  safe_limit integer := least(greatest(coalesce(page_limit, 50), 1), 1000);
  safe_offset integer := greatest(coalesce(page_offset, 0), 0);
  safe_sort_by text := case
    when sort_by in ('entry_date', 'company_name', 'operator_name') then sort_by
    else 'entry_date'
  end;
  safe_sort_dir text := case
    when lower(coalesce(sort_dir, 'desc')) = 'asc' then 'asc'
    else 'desc'
  end;
begin
  if trim(coalesce(search_query, '')) <> '' then
    tokens := array(
      select t
      from unnest(regexp_split_to_array(trim(search_query), '\s+')) as t
      where t <> ''
    );
  else
    tokens := array[]::text[];
  end if;

  return query
  with filtered as (
    select
      e.id,
      e.vehicle_id,
      v.vehicle_name,
      e.entry_date,
      e.company_name,
      e.party_name,
      e.entry_type,
      e.shift,
      e.operator_name,
      e.created_at,
      e.updated_at
    from public.daily_entries e
    join public.vehicles v on v.id = e.vehicle_id
    where
      (filter_vehicle_id is null or e.vehicle_id = filter_vehicle_id)
      and (filter_date is null or e.entry_date = filter_date)
      and (
        cardinality(tokens) = 0
        or not exists (
          select 1
          from unnest(tokens) as tok
          where not (
            v.vehicle_name ilike ('%' || tok || '%')
            or e.company_name ilike ('%' || tok || '%')
            or coalesce(e.party_name, '') ilike ('%' || tok || '%')
            or e.operator_name ilike ('%' || tok || '%')
            or to_char(e.entry_date, 'DD/MM/YYYY') ilike ('%' || tok || '%')
            or to_char(e.entry_date, 'YYYY-MM-DD') ilike ('%' || tok || '%')
            or e.shift::text ilike ('%' || tok || '%')
            or e.entry_type ilike ('%' || tok || '%')
          )
        )
      )
  )
  select
    f.id,
    f.vehicle_id,
    f.vehicle_name,
    f.entry_date,
    f.company_name,
    f.party_name,
    f.entry_type,
    f.shift,
    f.operator_name,
    f.created_at,
    f.updated_at,
    count(*) over()::bigint as total_count
  from filtered f
  order by
    case when safe_sort_by = 'entry_date' and safe_sort_dir = 'asc' then f.entry_date end asc,
    case when safe_sort_by = 'entry_date' and safe_sort_dir = 'desc' then f.entry_date end desc,
    case when safe_sort_by = 'company_name' and safe_sort_dir = 'asc' then lower(f.company_name) end asc,
    case when safe_sort_by = 'company_name' and safe_sort_dir = 'desc' then lower(f.company_name) end desc,
    case when safe_sort_by = 'operator_name' and safe_sort_dir = 'asc' then lower(f.operator_name) end asc,
    case when safe_sort_by = 'operator_name' and safe_sort_dir = 'desc' then lower(f.operator_name) end desc,
    f.updated_at desc,
    f.created_at desc
  limit safe_limit
  offset safe_offset;
end;
$$;
