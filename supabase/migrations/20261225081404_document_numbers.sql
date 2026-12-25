create type public.document_type as enum ('delivery_note', 'receipt', 'payment_slip');

create table public.document_prefixes (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  document_type public.document_type not null,
  prefix text not null check (prefix ~ '^[A-Z]{2,5}$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (brand_id, document_type),
  unique (brand_id, prefix)
);

create index document_prefixes_created_by_idx on public.document_prefixes (created_by);

create table public.document_numbers (
  brand_id uuid not null references public.brands (id),
  document_type public.document_type not null,
  period text not null check (period ~ '^[0-9]{4}$'),
  last_number integer not null check (last_number > 0),
  primary key (brand_id, document_type, period)
);

alter table public.document_prefixes enable row level security;
alter table public.document_numbers enable row level security;

grant select, update (prefix) on public.document_prefixes to authenticated;

create policy "staff read document prefixes of their brands" on public.document_prefixes
for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));

create policy "managers edit document prefixes of their brands" on public.document_prefixes
for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));

create trigger write_audit_log after insert or update or delete on public.document_prefixes
for each row execute function private.write_audit_log();

create function private.next_document_number(
  brand_id uuid,
  document_type public.document_type
) returns text
language plpgsql set search_path = ''
as $$
declare
  document_prefix text;
  current_period text := to_char(now() at time zone 'Asia/Jakarta', 'YYMM');
  next_number integer;
begin
  select prefixes.prefix into document_prefix
  from public.document_prefixes as prefixes
  where prefixes.brand_id = next_document_number.brand_id
    and prefixes.document_type = next_document_number.document_type;

  if document_prefix is null then
    raise exception 'Brand has no prefix for %', next_document_number.document_type using errcode = 'P0002';
  end if;

  insert into public.document_numbers as numbers (brand_id, document_type, period, last_number)
  values (next_document_number.brand_id, next_document_number.document_type, current_period, 1)
  on conflict on constraint document_numbers_pkey
  do update set last_number = numbers.last_number + 1
  returning numbers.last_number into next_number;

  return document_prefix || '-' || current_period || '-'
    || lpad(next_number::text, greatest(4, length(next_number::text)), '0');
end
$$;
