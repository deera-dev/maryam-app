create table private.old_sample_photos (
  work_order_id uuid primary key references public.work_orders (id),
  brand_id uuid not null references public.brands (id),
  file_name text not null check (length(file_name) between 1 and 200),
  created_at timestamptz not null default now()
);

create index old_sample_photos_brand_id_idx on private.old_sample_photos (brand_id);
alter table private.old_sample_photos enable row level security;

create or replace function private.read_doubleco(data jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  drop table if exists pg_temp.old_workers, pg_temp.old_workshops, pg_temp.old_rates, pg_temp.old_weeks, pg_temp.old_slips,
    pg_temp.old_additions, pg_temp.old_advances, pg_temp.old_fabrics, pg_temp.old_cutters, pg_temp.old_sizes,
    pg_temp.old_orders, pg_temp.old_order_sizes, pg_temp.old_cuts, pg_temp.old_cards;

  create temporary table old_workers on commit drop as
  select * from jsonb_to_recordset(data -> 'tailors') as typed (
    id uuid, code text, name text, phone text, status text, notes text, is_sample_maker boolean,
    created_at timestamptz, inactive_since timestamptz, archived_at timestamptz
  );
  create temporary table old_workshops on commit drop as
  select * from jsonb_to_recordset(data -> 'cmt_vendors') as typed (
    id uuid, code text, name text, is_active boolean, rate_s bigint, rate_m bigint, rate_l bigint, created_at timestamptz
  );
  create temporary table old_rates on commit drop as
  select * from jsonb_to_recordset(data -> 'wage_rates') as typed (
    wage_category text, amount bigint, effective_from date
  );
  create temporary table old_weeks on commit drop as
  select * from jsonb_to_recordset(data -> 'payroll_periods') as typed (
    id uuid, pay_on date, status text, locked_at timestamptz
  );
  create temporary table old_slips on commit drop as
  select typed.*, weeks.pay_on, weeks.status = 'locked' as is_closed, coalesce(weeks.locked_at, typed.created_at) as closed_at
  from jsonb_to_recordset(data -> 'payroll_lines') as typed (
    id uuid, payroll_period_id uuid, tailor_id uuid, gross_wage bigint, advance_repayment bigint, deduction_total bigint,
    addition_total bigint, new_advance_total bigint, paid_at timestamptz, created_at timestamptz
  )
  join pg_temp.old_weeks as weeks on weeks.id = typed.payroll_period_id;
  create temporary table old_additions on commit drop as
  select typed.*, slips.tailor_id, slips.pay_on, slips.is_closed
  from jsonb_to_recordset(data -> 'payroll_additions') as typed (
    id uuid, payroll_line_id uuid, kind text, amount bigint, notes text, quantity integer, sample_rate bigint,
    created_at timestamptz
  )
  join pg_temp.old_slips as slips on slips.id = typed.payroll_line_id;
  create temporary table old_advances on commit drop as
  select typed.*, coalesce(slips.is_closed, false) as is_closed
  from jsonb_to_recordset(data -> 'cash_advance_entries') as typed (
    id uuid, tailor_id uuid, entry_type text, amount bigint, entry_on date, notes text, payroll_line_id uuid,
    given_on date, import_batch_id uuid, created_at timestamptz
  )
  left join pg_temp.old_slips as slips on slips.id = typed.payroll_line_id;
  create temporary table old_fabrics on commit drop as
  select * from jsonb_to_recordset(data -> 'fabrics') as typed (id uuid, code text, name text, created_at timestamptz);
  create temporary table old_cutters on commit drop as
  select * from jsonb_to_recordset(data -> 'cutters') as typed (id uuid, name text, is_active boolean, created_at timestamptz);
  create temporary table old_sizes on commit drop as
  select * from jsonb_to_recordset(data -> 'sizes') as typed (
    id uuid, name text, sort_order integer, is_active boolean, created_at timestamptz
  );
  create temporary table old_cuts on commit drop as
  select * from jsonb_to_recordset(data -> 'work_order_items') as typed (
    id uuid, work_order_id uuid, size_id uuid, cut_quantity integer
  );
  create temporary table old_orders on commit drop as
  select
    typed.*, parts.found[1] as initials, parts.found[2]::integer as sequence_number, parts.found[3] as fabric_code,
    typed.id as model_id, patterns.code as pattern_code, cut.is_cut
  from jsonb_to_recordset(data -> 'work_orders') as typed (
    id uuid, number text, status text, ordered_on date, fabric_id uuid, fabric_combination_id uuid, cutter_id uuid,
    pattern_id uuid, repeat_no integer, wage_rate bigint, change_status text, change_notes text, additional_info text,
    sample_photo_public_id text, created_at timestamptz
  )
  left join jsonb_to_recordset(data -> 'patterns') as patterns (id uuid, code text) on patterns.id = typed.pattern_id
  cross join lateral (
    select regexp_match(typed.number, '^WO_([A-Z]{1,2})-([0-9]{1,6}) ([A-Z]{2,3})(?:_[0-9]+)?$') as found
  ) as parts
  cross join lateral (
    select exists (select from pg_temp.old_cuts as cuts where cuts.work_order_id = typed.id) as is_cut
  ) as cut
  where cut.is_cut or typed.status is distinct from 'cancelled';
  create temporary table old_order_sizes on commit drop as
  select chosen.work_order_id, chosen.size_id
  from jsonb_to_recordset(data -> 'work_order_sizes') as chosen (work_order_id uuid, size_id uuid)
  join pg_temp.old_orders as orders on orders.id = chosen.work_order_id
  union
  select cuts.work_order_id, cuts.size_id from pg_temp.old_cuts as cuts;
  create temporary table old_cards on commit drop as
  select typed.*, orders.model_id, orders.wage_rate as order_wage, cuts.size_id, coalesce(slips.is_closed, false) as is_closed
  from jsonb_to_recordset(data -> 'sewing_cards') as typed (
    id uuid, number text, work_order_item_id uuid, tailor_id uuid, cmt_vendor_id uuid, quantity integer, taken_on date,
    wage_category text, wage_rate bigint, cmt_rate bigint, status text, submitted_on date, submitted_at timestamptz,
    submitted_incomplete boolean, remaining_notes text, remaining_delivered_on date, payroll_line_id uuid,
    print_count integer, created_at timestamptz
  )
  left join pg_temp.old_cuts as cuts on cuts.id = typed.work_order_item_id
  left join pg_temp.old_orders as orders on orders.id = cuts.work_order_id
  left join pg_temp.old_slips as slips on slips.id = typed.payroll_line_id
  where typed.status <> 'cancelled';
end
$$;

create or replace function private.write_doubleco_orders(brand_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  period_id uuid;
begin
  if not exists (select from pg_temp.old_orders) then
    return;
  end if;
  insert into public.fiscal_periods (brand_id, name, starts_on)
  select write_doubleco_orders.brand_id, to_char(min(orders.ordered_on), 'YYYY'), min(orders.ordered_on)
  from pg_temp.old_orders as orders
  on conflict do nothing;
  period_id := private.current_fiscal_period(write_doubleco_orders.brand_id);

  insert into public.work_orders (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code,
    ordered_on, pattern_code, change_note, note, created_at
  )
  select
    orders.id, write_doubleco_orders.brand_id, period_id, cutters.id, orders.sequence_number, orders.repeat_no,
    fabrics.id, fabrics.short_code,
    private.repeated_code(
      private.model_code(orders.initials, orders.sequence_number, fabrics.short_code), orders.repeat_no
    ),
    orders.ordered_on, left(upper(private.clean_text(orders.pattern_code)), 40),
    case when orders.change_status = 'changed'
      then left(coalesce(private.clean_text(orders.change_notes), 'Ada perubahan'), 1000) end,
    left(private.clean_text(orders.additional_info), 1000), orders.created_at
  from pg_temp.old_orders as orders
  join public.cutters on cutters.brand_id = write_doubleco_orders.brand_id and cutters.initials = orders.initials
  join public.fabrics
    on fabrics.brand_id = write_doubleco_orders.brand_id
    and fabrics.short_code = private.short_code_of(orders.fabric_code);

  insert into public.work_order_sizes (brand_id, work_order_id, size_id)
  select write_doubleco_orders.brand_id, chosen.work_order_id, sizes.id
  from pg_temp.old_order_sizes as chosen
  join pg_temp.old_sizes as old on old.id = chosen.size_id
  join public.sizes
    on sizes.brand_id = write_doubleco_orders.brand_id and sizes.archived_at is null
    and lower(sizes.name) = lower(trim(old.name));

  insert into public.work_order_combinations (brand_id, work_order_id, fabric_id)
  select
    write_doubleco_orders.brand_id, orders.id,
    private.find_moved_fabric(write_doubleco_orders.brand_id, old.code, old.name)
  from pg_temp.old_orders as orders
  join pg_temp.old_fabrics as old on old.id = orders.fabric_combination_id
  where orders.fabric_combination_id <> orders.fabric_id;

  insert into private.old_sample_photos (work_order_id, brand_id, file_name)
  select orders.id, write_doubleco_orders.brand_id, regexp_replace(trim(orders.sample_photo_public_id), '^.*/', '')
  from pg_temp.old_orders as orders
  where trim(orders.sample_photo_public_id) ~ '[^/]$';
end
$$;

create function public.list_missing_sample_photos(brand_id uuid) returns table (
  work_order_id uuid,
  code text,
  file_name text
)
language sql stable security definer set search_path = ''
as $$
  select orders.id, orders.code, old.file_name
  from private.old_sample_photos as old
  join public.work_orders as orders on orders.id = old.work_order_id
  where old.brand_id = list_missing_sample_photos.brand_id
    and old.brand_id in (select private.owned_brand_ids())
    and private.is_developer(private.current_staff_id())
    and orders.photo_path is null
    and orders.voided_at is null
  order by orders.code
$$;

create function public.add_old_sample_photo(work_order_id uuid, photo_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.work_orders;
  path text;
begin
  select orders.* into ordered
  from public.work_orders as orders
  join private.old_sample_photos as old on old.work_order_id = orders.id
  where orders.id = add_old_sample_photo.work_order_id
    and orders.brand_id in (select private.owned_brand_ids())
    and private.is_developer(private.current_staff_id())
  for update of orders;
  if ordered.id is null then
    raise exception 'Only the developer adds old photos' using errcode = '42501';
  end if;
  if ordered.photo_path is not null then
    return;
  end if;

  path := concat_ws('/', ordered.brand_id, ordered.id, add_old_sample_photo.photo_id);
  perform private.require_photo(path);
  perform set_config('app.reason', 'Pindahan dari Doubleco', true);

  update public.work_orders as current_order set photo_path = path where current_order.id = ordered.id;
  update public.product_models as models set photo_path = path
  where models.work_order_id = ordered.id and models.voided_at is null and models.photo_path is null;
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function public.list_missing_sample_photos, public.add_old_sample_photo from public, anon;
grant execute on function public.list_missing_sample_photos, public.add_old_sample_photo to authenticated;
