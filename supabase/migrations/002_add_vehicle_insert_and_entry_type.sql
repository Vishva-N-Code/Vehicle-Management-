-- Incremental update for existing databases:
-- 1. Allow adding new vehicles without login
-- 2. Add entry_type ('shift' | 'hours') to daily_entries
-- 3. Update search_daily_entries RPC to return entry_type

alter table public.daily_entries
  add column if not exists entry_type text not null default 'shift' check (entry_type in ('shift', 'hours'));

drop policy if exists "Public insert vehicles" on public.vehicles;
create policy "Public insert vehicles"
  on public.vehicles for insert
  to anon, authenticated
  with check (true);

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
