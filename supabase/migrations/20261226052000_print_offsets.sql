create type public.printed_paper as enum ('sewing_card', 'work_order_card', 'production_receipt');

create table public.print_offsets (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  paper public.printed_paper not null,
  top_mm numeric(3, 1) not null check (top_mm between -20 and 20),
  left_mm numeric(3, 1) not null check (left_mm between -20 and 20),
  constraint print_offsets_paper_key unique (brand_id, paper)
);

alter table public.print_offsets enable row level security;

grant select, insert (brand_id, paper, top_mm, left_mm), update (top_mm, left_mm)
on public.print_offsets to authenticated;

create policy "printing staff read offsets of their brands" on public.print_offsets for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance,cutting,fabric_warehouse}')));
create policy "sewing staff add offsets to their brands" on public.print_offsets for insert to authenticated
with check (brand_id in (select private.brand_ids_with_role('{sewing}')));
create policy "sewing staff change offsets of their brands" on public.print_offsets for update to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing}')))
with check (brand_id in (select private.brand_ids_with_role('{sewing}')));

create trigger write_audit_log after insert or update or delete on public.print_offsets
for each row execute function private.write_audit_log();

create function public.save_print_offset(
  brand_id uuid,
  paper public.printed_paper,
  top_mm numeric,
  left_mm numeric
) returns void
language sql set search_path = ''
as $$
  insert into public.print_offsets as saved (brand_id, paper, top_mm, left_mm)
  values (
    save_print_offset.brand_id,
    save_print_offset.paper,
    save_print_offset.top_mm,
    save_print_offset.left_mm
  )
  on conflict on constraint print_offsets_paper_key do update
  set top_mm = excluded.top_mm, left_mm = excluded.left_mm
$$;

revoke execute on function public.save_print_offset(uuid, public.printed_paper, numeric, numeric) from public, anon;
grant execute on function public.save_print_offset(uuid, public.printed_paper, numeric, numeric) to authenticated;
