-- Add Owner Work and Other Works tables, indexes, triggers, RLS, and search RPCs

-- 1. Owner Works Table (Date, Tonne, Company, Shift)
create table if not exists public.owner_works (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  tonne numeric(8, 2) not null check (tonne >= 0),
  company_name text not null check (char_length(trim(company_name)) > 0),
  entry_type text not null default 'shift' check (entry_type in ('shift', 'hours')),
  shift numeric(6, 2) not null check (shift >= 0),
  client_request_id uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_owner_works_date_desc
  on public.owner_works (entry_date desc, created_at desc);

create index if not exists idx_owner_works_company_trgm
  on public.owner_works using gin (company_name gin_trgm_ops);

drop trigger if exists trg_owner_works_updated_at on public.owner_works;
create trigger trg_owner_works_updated_at
  before update on public.owner_works
  for each row
  execute function public.handle_updated_at();

create or replace function public.sync_owner_work_company()
returns trigger
language plpgsql
as $$
begin
  if trim(new.company_name) <> '' then
    insert into public.companies (company_name)
    values (trim(new.company_name))
    on conflict (company_name) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_owner_work_company on public.owner_works;
create trigger trg_sync_owner_work_company
  after insert or update on public.owner_works
  for each row
  execute function public.sync_owner_work_company();

alter table public.owner_works enable row level security;

drop policy if exists "Public read owner_works" on public.owner_works;
create policy "Public read owner_works"
  on public.owner_works for select
  to anon, authenticated
  using (true);

drop policy if exists "Public insert owner_works" on public.owner_works;
create policy "Public insert owner_works"
  on public.owner_works for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Public update owner_works" on public.owner_works;
create policy "Public update owner_works"
  on public.owner_works for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Public delete owner_works" on public.owner_works;
create policy "Public delete owner_works"
  on public.owner_works for delete
  to anon, authenticated
  using (true);

-- 2. Other Works Table (Date, Party, Company, Vehicle, Shift/Hours)
create table if not exists public.other_works (
  id uuid primary key default gen_random_uuid(),
  entry_date date not null,
  party_name text not null check (char_length(trim(party_name)) > 0),
  company_name text not null check (char_length(trim(company_name)) > 0),
  vehicle_name text not null check (char_length(trim(vehicle_name)) > 0),
  entry_type text not null default 'shift' check (entry_type in ('shift', 'hours')),
  shift numeric(6, 2) not null check (shift >= 0),
  client_request_id uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_other_works_date_desc
  on public.other_works (entry_date desc, created_at desc);

create index if not exists idx_other_works_party_trgm
  on public.other_works using gin (party_name gin_trgm_ops);

create index if not exists idx_other_works_company_trgm
  on public.other_works using gin (company_name gin_trgm_ops);

create index if not exists idx_other_works_vehicle_trgm
  on public.other_works using gin (vehicle_name gin_trgm_ops);

drop trigger if exists trg_other_works_updated_at on public.other_works;
create trigger trg_other_works_updated_at
  before update on public.other_works
  for each row
  execute function public.handle_updated_at();

create or replace function public.sync_other_work_lookups()
returns trigger
language plpgsql
as $$
begin
  if trim(new.company_name) <> '' then
    insert into public.companies (company_name)
    values (trim(new.company_name))
    on conflict (company_name) do nothing;
  end if;
  if trim(new.party_name) <> '' then
    insert into public.parties (party_name)
    values (trim(new.party_name))
    on conflict (party_name) do nothing;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_sync_other_work_lookups on public.other_works;
create trigger trg_sync_other_work_lookups
  after insert or update on public.other_works
  for each row
  execute function public.sync_other_work_lookups();

alter table public.other_works enable row level security;

drop policy if exists "Public read other_works" on public.other_works;
create policy "Public read other_works"
  on public.other_works for select
  to anon, authenticated
  using (true);

drop policy if exists "Public insert other_works" on public.other_works;
create policy "Public insert other_works"
  on public.other_works for insert
  to anon, authenticated
  with check (true);

drop policy if exists "Public update other_works" on public.other_works;
create policy "Public update other_works"
  on public.other_works for update
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Public delete other_works" on public.other_works;
create policy "Public delete other_works"
  on public.other_works for delete
  to anon, authenticated
  using (true);

-- 3. Search RPCs
drop function if exists public.search_owner_works(text, date, integer, integer);
create or replace function public.search_owner_works(
  search_query text default '',
  filter_date date default null,
  page_limit integer default 50,
  page_offset integer default 0
)
returns table (
  id uuid,
  entry_date date,
  tonne numeric,
  company_name text,
  entry_type text,
  shift numeric,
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
      o.id,
      o.entry_date,
      o.tonne,
      o.company_name,
      o.entry_type,
      o.shift,
      o.created_at,
      o.updated_at
    from public.owner_works o
    where
      (filter_date is null or o.entry_date = filter_date)
      and (
        cardinality(tokens) = 0
        or not exists (
          select 1
          from unnest(tokens) as tok
          where not (
            o.company_name ilike ('%' || tok || '%')
            or o.tonne::text ilike ('%' || tok || '%')
            or o.shift::text ilike ('%' || tok || '%')
            or o.entry_type ilike ('%' || tok || '%')
            or to_char(o.entry_date, 'DD/MM/YYYY') ilike ('%' || tok || '%')
            or to_char(o.entry_date, 'YYYY-MM-DD') ilike ('%' || tok || '%')
          )
        )
      )
  )
  select
    f.id,
    f.entry_date,
    f.tonne,
    f.company_name,
    f.entry_type,
    f.shift,
    f.created_at,
    f.updated_at,
    count(*) over()::bigint as total_count
  from filtered f
  order by f.entry_date desc, f.updated_at desc, f.created_at desc
  limit safe_limit
  offset safe_offset;
end;
$$;

drop function if exists public.search_other_works(text, date, integer, integer);
create or replace function public.search_other_works(
  search_query text default '',
  filter_date date default null,
  page_limit integer default 50,
  page_offset integer default 0
)
returns table (
  id uuid,
  entry_date date,
  party_name text,
  company_name text,
  vehicle_name text,
  entry_type text,
  shift numeric,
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
      o.id,
      o.entry_date,
      o.party_name,
      o.company_name,
      o.vehicle_name,
      o.entry_type,
      o.shift,
      o.created_at,
      o.updated_at
    from public.other_works o
    where
      (filter_date is null or o.entry_date = filter_date)
      and (
        cardinality(tokens) = 0
        or not exists (
          select 1
          from unnest(tokens) as tok
          where not (
            o.party_name ilike ('%' || tok || '%')
            or o.company_name ilike ('%' || tok || '%')
            or o.vehicle_name ilike ('%' || tok || '%')
            or o.shift::text ilike ('%' || tok || '%')
            or o.entry_type ilike ('%' || tok || '%')
            or to_char(o.entry_date, 'DD/MM/YYYY') ilike ('%' || tok || '%')
            or to_char(o.entry_date, 'YYYY-MM-DD') ilike ('%' || tok || '%')
          )
        )
      )
  )
  select
    f.id,
    f.entry_date,
    f.party_name,
    f.company_name,
    f.vehicle_name,
    f.entry_type,
    f.shift,
    f.created_at,
    f.updated_at,
    count(*) over()::bigint as total_count
  from filtered f
  order by f.entry_date desc, f.updated_at desc, f.created_at desc
  limit safe_limit
  offset safe_offset;
end;
$$;
