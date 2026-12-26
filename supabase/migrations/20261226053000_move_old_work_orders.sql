alter table public.work_orders add column repeat_number integer not null default 1 check (repeat_number > 0);

drop index public.work_orders_sequence_number_key;
create unique index work_orders_sequence_number_key
on public.work_orders (cutter_id, fiscal_period_id, sequence_number, repeat_number)
where voided_at is null;

create function private.repeated_code(code text, repeat_number integer) returns text
language sql immutable set search_path = ''
as $$ select concat_ws('_', repeated_code.code, case when repeat_number > 1 then repeat_number end) $$;

create or replace function private.keep_ordered_number() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.work_orders as orders
    where orders.cutter_id = new.cutter_id
      and orders.fiscal_period_id = new.fiscal_period_id
      and orders.sequence_number = new.sequence_number
      and orders.repeat_number = new.repeat_number
      and orders.voided_at is null
      and orders.id is distinct from new.work_order_id
  ) then
    raise exception 'This number is on a work order' using errcode = 'WO004';
  end if;
  return new;
end
$$;

create or replace function public.save_work_order(
  work_order_id uuid,
  brand_id uuid,
  cutter_id uuid,
  ordered_on date,
  main_fabric_id uuid,
  combination_fabric_ids uuid[],
  size_ids uuid[],
  pattern_code text default null,
  change_note text default null,
  note text default null,
  photo_path text default null,
  short_code text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.work_orders;
  cutter public.cutters;
  fabric public.fabrics;
begin
  perform private.require_brand(save_work_order.brand_id, '{cutting,fabric_warehouse}');
  if exists (select from public.work_orders where work_orders.id = save_work_order.work_order_id) then
    ordered := private.lock_uncut_order(save_work_order.work_order_id);
  end if;

  select * into cutter from public.cutters
  where cutters.id = save_work_order.cutter_id and cutters.brand_id = save_work_order.brand_id
  for no key update;
  select * into fabric from public.fabrics
  where fabrics.id = save_work_order.main_fabric_id and fabrics.brand_id = save_work_order.brand_id;
  if cutter.id is null or fabric.id is null or ordered.brand_id <> save_work_order.brand_id then
    raise exception 'This cutter or fabric belongs to another brand' using errcode = '42501';
  end if;
  if coalesce(cardinality(save_work_order.size_ids), 0) = 0 then
    raise exception 'A work order needs sizes' using errcode = 'WO003';
  end if;

  ordered.photo_path := private.clean_text(save_work_order.photo_path);
  if ordered.photo_path is not null then
    if split_part(ordered.photo_path, '/', 1) <> save_work_order.brand_id::text then
      raise exception 'This photo belongs to another brand' using errcode = '42501';
    end if;
    perform private.require_photo(ordered.photo_path);
  end if;

  if ordered.cutter_id is distinct from cutter.id then
    ordered.fiscal_period_id := private.current_fiscal_period(save_work_order.brand_id);
    ordered.sequence_number := private.next_model_number(cutter.id);
    ordered.repeat_number := 1;
  end if;
  ordered.short_code := coalesce(upper(private.clean_text(save_work_order.short_code)), fabric.short_code);
  ordered.code := private.repeated_code(
    private.model_code(cutter.initials, ordered.sequence_number, ordered.short_code), ordered.repeat_number
  );

  insert into public.work_orders as current_order (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code,
    ordered_on, pattern_code, change_note, note, photo_path
  ) values (
    save_work_order.work_order_id,
    save_work_order.brand_id,
    ordered.fiscal_period_id,
    cutter.id,
    ordered.sequence_number,
    ordered.repeat_number,
    fabric.id,
    ordered.short_code,
    ordered.code,
    save_work_order.ordered_on,
    upper(private.clean_text(save_work_order.pattern_code)),
    private.clean_text(save_work_order.change_note),
    private.clean_text(save_work_order.note),
    ordered.photo_path
  )
  on conflict (id) do update set
    fiscal_period_id = excluded.fiscal_period_id,
    cutter_id = excluded.cutter_id,
    sequence_number = excluded.sequence_number,
    repeat_number = excluded.repeat_number,
    main_fabric_id = excluded.main_fabric_id,
    short_code = excluded.short_code,
    code = excluded.code,
    ordered_on = excluded.ordered_on,
    pattern_code = excluded.pattern_code,
    change_note = excluded.change_note,
    note = excluded.note,
    photo_path = excluded.photo_path;

  delete from public.work_order_sizes as chosen
  where chosen.work_order_id = save_work_order.work_order_id
    and chosen.size_id <> all (save_work_order.size_ids);
  insert into public.work_order_sizes (brand_id, work_order_id, size_id)
  select distinct save_work_order.brand_id, save_work_order.work_order_id, wanted.id
  from unnest(save_work_order.size_ids) as wanted (id)
  on conflict do nothing;

  delete from public.work_order_combinations as combined
  where combined.work_order_id = save_work_order.work_order_id
    and (combined.fabric_id = fabric.id or combined.fabric_id <> all (save_work_order.combination_fabric_ids));
  insert into public.work_order_combinations (brand_id, work_order_id, fabric_id)
  select distinct save_work_order.brand_id, save_work_order.work_order_id, wanted.id
  from unnest(save_work_order.combination_fabric_ids) as wanted (id)
  where wanted.id <> fabric.id
  on conflict do nothing;

  perform private.finish_draft(save_work_order.draft_id, save_work_order.editing_key);
  return ordered.code;
end
$$;

create or replace function public.preview_work_order_code(
  brand_id uuid,
  cutter_id uuid,
  main_fabric_id uuid,
  short_code text default null,
  work_order_id uuid default null
) returns text
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(preview_work_order_code.brand_id, '{cutting,fabric_warehouse}');
  return (
    select private.repeated_code(
      private.model_code(
        cutters.initials,
        coalesce(ordered.sequence_number, private.next_model_number(cutters.id)),
        coalesce(upper(private.clean_text(preview_work_order_code.short_code)), fabrics.short_code)
      ),
      ordered.repeat_number
    )
    from public.cutters
    join public.fabrics on fabrics.brand_id = cutters.brand_id
    left join public.work_orders as ordered
      on ordered.id = preview_work_order_code.work_order_id and ordered.cutter_id = cutters.id
    where cutters.id = preview_work_order_code.cutter_id
      and cutters.brand_id = preview_work_order_code.brand_id
      and fabrics.id = preview_work_order_code.main_fabric_id
  );
end
$$;

create or replace function public.record_cutting(
  product_model_id uuid,
  brand_id uuid,
  cutter_id uuid,
  cut_on date,
  main_fabric_id uuid,
  short_code text,
  usages jsonb,
  results jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null,
  work_order_id uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.work_orders;
  cutter public.cutters;
  model public.product_models;
begin
  perform private.require_brand(record_cutting.brand_id, '{cutting,fabric_warehouse}');

  if record_cutting.work_order_id is not null then
    ordered := private.lock_uncut_order(record_cutting.work_order_id);
    if (ordered.brand_id, ordered.cutter_id, ordered.main_fabric_id)
      is distinct from (record_cutting.brand_id, record_cutting.cutter_id, record_cutting.main_fabric_id)
    then
      raise exception 'The work order names another cutter or fabric' using errcode = 'WO005';
    end if;
  end if;

  select * into cutter from public.cutters
  where cutters.id = record_cutting.cutter_id and cutters.brand_id = record_cutting.brand_id
  for no key update;
  if cutter.id is null then
    raise exception 'This cutter belongs to another brand' using errcode = '42501';
  end if;

  perform private.lock_fabric_lots(record_cutting.usages);
  perform private.check_cutting(record_cutting.brand_id, record_cutting.cut_on, record_cutting.usages);

  if ordered.id is null then
    model.fiscal_period_id := private.current_fiscal_period(record_cutting.brand_id);
    model.sequence_number := private.next_model_number(cutter.id);
    model.short_code := upper(trim(record_cutting.short_code));
    model.code := private.model_code(cutter.initials, model.sequence_number, model.short_code);
  else
    model.fiscal_period_id := ordered.fiscal_period_id;
    model.sequence_number := ordered.sequence_number;
    model.short_code := ordered.short_code;
    model.code := ordered.code;
  end if;

  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code, cut_on,
    note, work_order_id, photo_path
  ) values (
    record_cutting.product_model_id,
    record_cutting.brand_id,
    model.fiscal_period_id,
    cutter.id,
    model.sequence_number,
    coalesce(ordered.repeat_number, 1),
    record_cutting.main_fabric_id,
    model.short_code,
    model.code,
    record_cutting.cut_on,
    private.clean_text(record_cutting.note),
    ordered.id,
    ordered.photo_path
  );

  insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
  select record_cutting.brand_id, record_cutting.product_model_id, split.lot_id, split.quantity
  from private.split_fabric_usages(record_cutting.brand_id, record_cutting.usages) as split
  where split.quantity > 0;

  insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select
    record_cutting.brand_id, record_cutting.product_model_id, cut.colorway_id, cut.size_id, cut.quantity
  from jsonb_to_recordset(record_cutting.results) as cut (colorway_id uuid, size_id uuid, quantity integer);

  perform private.require_cut_colors(record_cutting.product_model_id);
  perform private.finish_draft(record_cutting.draft_id, record_cutting.editing_key);
  return model.code;
end
$$;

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
    created_at timestamptz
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

create or replace function private.find_doubleco_problems(brand_id uuid) returns table (kind text, name text)
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
begin
  return query
  select 'moved_before', workers.code
  from public.workers join pg_temp.old_workers as old on old.id = workers.id
  union all
  select 'empty', '' where not exists (select from pg_temp.old_workers)
  union all
  select 'worker', old.code from pg_temp.old_workers as old
  where upper(trim(old.code)) !~ '^[A-Z0-9][A-Z0-9 ./-]{0,19}$' or length(trim(old.name)) not between 1 and 100
  union all
  select 'worker_code_taken', upper(trim(old.code)) from pg_temp.old_workers as old
  where old.status = 'active' and exists (
    select from public.workers as taken
    where taken.brand_id = find_doubleco_problems.brand_id and taken.archived_at is null and taken.id <> old.id
      and taken.code = upper(trim(old.code))
  )
  union all
  select 'worker_code_twice', upper(trim(old.code)) from pg_temp.old_workers as old
  where old.status = 'active' group by upper(trim(old.code)) having count(*) > 1
  union all
  select 'workshop', old.code from pg_temp.old_workshops as old
  where upper(trim(old.code)) !~ '^[A-Z0-9][A-Z0-9 ./-]{0,19}$' or length(trim(old.name)) not between 1 and 100
  union all
  select 'workshop_code_taken', upper(trim(old.code)) from pg_temp.old_workshops as old
  where old.is_active and exists (
    select from public.sewing_workshops as taken
    where taken.brand_id = find_doubleco_problems.brand_id and taken.archived_at is null
      and taken.code = upper(trim(old.code))
  )
  union all
  select 'wage_rate_differs', old.wage_category from pg_temp.old_rates as old
  join public.wage_rates as kept
    on kept.brand_id = find_doubleco_problems.brand_id and kept.sewing_workshop_id is null
    and kept.effective_from = old.effective_from and kept.level = private.level_of(old.wage_category)
  where kept.amount <> old.amount
  union all
  select 'order_number', coalesce(orders.number, '') from pg_temp.old_orders as orders
  where orders.initials is null or orders.cutter_id is null or orders.fabric_id is null
    or orders.repeat_no is null or orders.repeat_no < 1
  union all
  select 'cutter_initials', orders.initials from pg_temp.old_orders as orders
  where orders.initials is not null
  group by orders.initials having count(distinct orders.cutter_id) > 1
  union all
  select 'cutter_initials_taken', taken.initials
  from public.cutters as taken
  join (
    select distinct orders.initials, cutters.name
    from pg_temp.old_orders as orders join pg_temp.old_cutters as cutters on cutters.id = orders.cutter_id
  ) as old on old.initials = taken.initials
  where taken.brand_id = find_doubleco_problems.brand_id and lower(taken.name) <> lower(trim(old.name))
  union all
  select 'order_twice', min(orders.number) from pg_temp.old_orders as orders
  where orders.initials is not null
  group by orders.initials, orders.sequence_number, orders.repeat_no having count(*) > 1
  union all
  select 'model_taken', models.code
  from public.product_models as models
  join public.cutters on cutters.id = models.cutter_id
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id and periods.ends_on is null
  join pg_temp.old_orders as orders
    on orders.initials = cutters.initials and orders.sequence_number = models.sequence_number
    and orders.repeat_no = models.repeat_number
  where models.brand_id = find_doubleco_problems.brand_id and models.voided_at is null
  union all
  select 'order_taken', taken.code
  from public.work_orders as taken
  join public.cutters on cutters.id = taken.cutter_id
  join public.fiscal_periods as periods on periods.id = taken.fiscal_period_id and periods.ends_on is null
  join pg_temp.old_orders as orders
    on orders.initials = cutters.initials and orders.sequence_number = taken.sequence_number
    and orders.repeat_no = taken.repeat_number
  where taken.brand_id = find_doubleco_problems.brand_id and taken.voided_at is null
  union all
  select 'order_sizes', orders.number from pg_temp.old_orders as orders
  where not exists (select from pg_temp.old_order_sizes as chosen where chosen.work_order_id = orders.id)
  union all
  select 'card', coalesce(cards.number, '') from pg_temp.old_cards as cards
  where cards.number !~ '^KJ-[0-9]{4}-[0-9]{4,}$' or cards.model_id is null
    or private.level_of(cards.wage_category) is null
    or (cards.submitted_on is not null and num_nonnulls(cards.tailor_id, cards.cmt_vendor_id) <> 1)
  union all
  select 'card_taken', cards.number from pg_temp.old_cards as cards
  join public.sewing_cards as taken
    on taken.brand_id = find_doubleco_problems.brand_id and taken.number = cards.number
  union all
  select 'more_cards_than_cut', orders.number
  from pg_temp.old_cuts as cuts
  join pg_temp.old_orders as orders on orders.id = cuts.work_order_id
  join pg_temp.old_cards as cards on cards.work_order_item_id = cuts.id
  group by orders.number, cuts.id, cuts.cut_quantity having sum(cards.quantity) > cuts.cut_quantity
  union all
  select 'below_zero', to_char(slips.pay_on, 'YYYY-MM-DD') || ' ' || workers.code
  from pg_temp.old_slips as slips join pg_temp.old_workers as workers on workers.id = slips.tailor_id
  where slips.is_closed
    and slips.gross_wage + slips.addition_total - slips.deduction_total - slips.advance_repayment
      + slips.new_advance_total < 0;
end
$$;

create function private.find_moved_fabric(brand_id uuid, old_code text, name text) returns uuid
language sql stable set search_path = ''
as $$
  select fabrics.id from public.fabrics
  where fabrics.brand_id = find_moved_fabric.brand_id
    and case
      when find_moved_fabric.old_code is not null
      then fabrics.short_code = private.short_code_of(find_moved_fabric.old_code)
      else lower(trim(fabrics.name)) = lower(trim(find_moved_fabric.name))
    end
  order by fabrics.archived_at is not null, fabrics.created_at, fabrics.id
  limit 1
$$;

create or replace function private.write_doubleco_masters(brand_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  unknown_supplier_id uuid := gen_random_uuid();
  unknown_type_id uuid := gen_random_uuid();
  unknown_color_id uuid := gen_random_uuid();
  combined record;
begin
  insert into public.workers (id, brand_id, code, name, phone, note, does_sewing, makes_samples, created_at, archived_at)
  select
    old.id, write_doubleco_masters.brand_id, upper(trim(old.code)), trim(old.name),
    case when trim(old.phone) ~ '^[0-9+][0-9 -]{5,19}$' then trim(old.phone) end,
    left(nullif(trim(old.notes), ''), 500), true, coalesce(old.is_sample_maker, false), old.created_at,
    case when old.status <> 'active' then coalesce(old.archived_at, old.inactive_since, now()) end
  from pg_temp.old_workers as old;

  insert into public.sewing_workshops (id, brand_id, code, name, created_at, archived_at)
  select
    old.id, write_doubleco_masters.brand_id, upper(trim(old.code)), trim(old.name), old.created_at,
    case when not old.is_active then now() end
  from pg_temp.old_workshops as old;

  insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from)
  select write_doubleco_masters.brand_id, null, private.level_of(old.wage_category), old.amount, old.effective_from
  from pg_temp.old_rates as old
  on conflict do nothing;

  insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from)
  with paid as (
    select
      cards.cmt_vendor_id, private.level_of(cards.wage_category) as level, cards.cmt_rate as amount,
      least(cards.taken_on, cards.submitted_on) as day,
      lag(cards.cmt_rate) over (
        partition by cards.cmt_vendor_id, cards.wage_category
        order by least(cards.taken_on, cards.submitted_on), cards.number
      ) as earlier_amount
    from pg_temp.old_cards as cards where cards.cmt_vendor_id is not null
  )
  select write_doubleco_masters.brand_id, paid.cmt_vendor_id, paid.level, paid.amount, paid.day
  from paid where paid.amount is distinct from paid.earlier_amount
  on conflict do nothing;

  insert into public.wage_rates (brand_id, sewing_workshop_id, level, amount, effective_from)
  select
    write_doubleco_masters.brand_id, old.id, prices.level::public.wage_level, prices.amount,
    greatest((old.created_at at time zone 'Asia/Jakarta')::date, last_paid.effective_from + 1, (
      select max(cards.taken_on) + 1 from pg_temp.old_cards as cards
      where cards.cmt_vendor_id = old.id and private.level_of(cards.wage_category) = prices.level::public.wage_level
    ))
  from pg_temp.old_workshops as old
  cross join lateral (
    values ('easy', old.rate_s), ('medium', old.rate_m), ('hard', old.rate_l)
  ) as prices (level, amount)
  left join lateral (
    select rates.amount, rates.effective_from from public.wage_rates as rates
    where rates.sewing_workshop_id = old.id and rates.level = prices.level::public.wage_level
    order by rates.effective_from desc limit 1
  ) as last_paid on true
  where prices.amount > 0 and prices.amount is distinct from last_paid.amount;

  insert into public.sizes (brand_id, name, sort_order, created_at, archived_at)
  select
    write_doubleco_masters.brand_id, trim(old.name),
    (select coalesce(max(kept.sort_order), 0) from public.sizes as kept where kept.brand_id = write_doubleco_masters.brand_id)
      + (row_number() over (order by old.sort_order))::integer,
    old.created_at, case when not old.is_active then now() end
  from pg_temp.old_sizes as old
  where exists (select from pg_temp.old_order_sizes as chosen where chosen.size_id = old.id) and not exists (
    select from public.sizes as kept
    where kept.brand_id = write_doubleco_masters.brand_id and kept.archived_at is null
      and lower(kept.name) = lower(trim(old.name))
  );

  insert into public.cutters (brand_id, name, initials, created_at, archived_at)
  select distinct
    write_doubleco_masters.brand_id, trim(old.name), orders.initials, old.created_at, case when not old.is_active then now() end
  from pg_temp.old_orders as orders
  join pg_temp.old_cutters as old on old.id = orders.cutter_id
  where not exists (
    select from public.cutters as kept
    where kept.brand_id = write_doubleco_masters.brand_id and kept.initials = orders.initials
  );

  insert into public.suppliers (id, brand_id, name)
  select unknown_supplier_id, write_doubleco_masters.brand_id, 'Belum dicatat'
  where not exists (
    select from public.suppliers as kept
    where kept.brand_id = write_doubleco_masters.brand_id and kept.archived_at is null and lower(kept.name) = 'belum dicatat'
  );
  insert into public.fabric_types (id, brand_id, name)
  select unknown_type_id, write_doubleco_masters.brand_id, 'Belum dicatat'
  where not exists (
    select from public.fabric_types as kept
    where kept.brand_id = write_doubleco_masters.brand_id and kept.archived_at is null and lower(kept.name) = 'belum dicatat'
  );
  insert into public.colors (id, brand_id, name)
  select unknown_color_id, write_doubleco_masters.brand_id, 'Belum dicatat'
  where not exists (
    select from public.colors as kept
    where kept.brand_id = write_doubleco_masters.brand_id and kept.archived_at is null and lower(kept.name) = 'belum dicatat'
  );

  insert into public.fabrics (brand_id, supplier_id, fabric_type_id, name, short_code, unit, created_at)
  select distinct on (private.short_code_of(orders.fabric_code))
    write_doubleco_masters.brand_id, suppliers.id, types.id, trim(old.name), private.short_code_of(orders.fabric_code),
    'yard'::public.fabric_unit, old.created_at
  from pg_temp.old_orders as orders
  join pg_temp.old_fabrics as old on old.id = orders.fabric_id
  join public.suppliers
    on suppliers.brand_id = write_doubleco_masters.brand_id and suppliers.archived_at is null
    and lower(suppliers.name) = 'belum dicatat'
  join public.fabric_types as types
    on types.brand_id = write_doubleco_masters.brand_id and types.archived_at is null and lower(types.name) = 'belum dicatat'
  order by private.short_code_of(orders.fabric_code), old.created_at
  on conflict on constraint fabrics_short_code_key do nothing;

  for combined in
    select old.code, trim(old.name) as name, old.created_at from pg_temp.old_fabrics as old
    where old.id in (select orders.fabric_combination_id from pg_temp.old_orders as orders)
    order by old.created_at, old.name
  loop
    insert into public.fabrics (brand_id, supplier_id, fabric_type_id, name, short_code, unit, created_at)
    select
      write_doubleco_masters.brand_id, suppliers.id, types.id, combined.name,
      coalesce(
        private.short_code_of(combined.code), private.free_short_code(write_doubleco_masters.brand_id, combined.name, '{}')
      ),
      'yard', combined.created_at
    from public.suppliers
    join public.fabric_types as types
      on types.brand_id = suppliers.brand_id and types.archived_at is null and lower(types.name) = 'belum dicatat'
    where suppliers.brand_id = write_doubleco_masters.brand_id and suppliers.archived_at is null
      and lower(suppliers.name) = 'belum dicatat'
      and private.find_moved_fabric(write_doubleco_masters.brand_id, combined.code, combined.name) is null;
  end loop;

  insert into public.fabric_colorways (brand_id, fabric_id, color_id)
  select write_doubleco_masters.brand_id, fabrics.id, colors.id
  from public.fabrics
  join public.colors
    on colors.brand_id = fabrics.brand_id and colors.archived_at is null and lower(colors.name) = 'belum dicatat'
  where fabrics.brand_id = write_doubleco_masters.brand_id
    and fabrics.short_code in (select private.short_code_of(orders.fabric_code) from pg_temp.old_orders as orders)
  on conflict do nothing;
end
$$;

create function private.write_doubleco_orders(brand_id uuid) returns void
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
end
$$;

create or replace function private.write_doubleco_cards(brand_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  period_id uuid;
begin
  if exists (select from pg_temp.old_orders) then
    period_id := private.current_fiscal_period(write_doubleco_cards.brand_id);
  end if;

  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code, cut_on,
    note, work_order_id, created_at
  )
  select
    orders.id, write_doubleco_cards.brand_id, period_id, cutters.id, orders.sequence_number, orders.repeat_no, fabrics.id,
    fabrics.short_code,
    private.repeated_code(
      private.model_code(orders.initials, orders.sequence_number, fabrics.short_code), orders.repeat_no
    ),
    orders.ordered_on, 'Dari Doubleco: ' || orders.number || to_char(orders.ordered_on, ' (DD-MM-YYYY)'),
    orders.id, orders.created_at
  from pg_temp.old_orders as orders
  join public.cutters on cutters.brand_id = write_doubleco_cards.brand_id and cutters.initials = orders.initials
  join public.fabrics
    on fabrics.brand_id = write_doubleco_cards.brand_id
    and fabrics.short_code = private.short_code_of(orders.fabric_code)
  where orders.is_cut;

  insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select write_doubleco_cards.brand_id, orders.model_id, colorways.id, sizes.id, sum(cuts.cut_quantity)
  from pg_temp.old_cuts as cuts
  join pg_temp.old_orders as orders on orders.id = cuts.work_order_id
  join pg_temp.old_sizes as old on old.id = cuts.size_id
  join public.sizes
    on sizes.brand_id = write_doubleco_cards.brand_id and sizes.archived_at is null and lower(sizes.name) = lower(trim(old.name))
  join public.product_models as models on models.id = orders.model_id
  join public.fabric_colorways as colorways
    on colorways.fabric_id = models.main_fabric_id and colorways.code is null and colorways.archived_at is null
  join public.colors on colors.id = colorways.color_id and lower(colors.name) = 'belum dicatat'
  group by orders.model_id, colorways.id, sizes.id;

  insert into public.product_model_wages (brand_id, product_model_id, level, own_wage)
  select distinct on (cards.model_id)
    write_doubleco_cards.brand_id, cards.model_id, private.level_of(cards.wage_category), cards.order_wage
  from pg_temp.old_cards as cards
  order by cards.model_id, cards.taken_on desc, cards.number;

  insert into public.sewing_cards (
    id, brand_id, number, product_model_id, size_id, taken_on, worker_id, sewing_workshop_id, wage_rate,
    handed_in_on, handed_in_at, is_incomplete, incomplete_note, completed_on, print_count, wage_payment_id, is_past, created_at
  )
  select
    cards.id, write_doubleco_cards.brand_id, cards.number, cards.model_id, sizes.id,
    least(cards.taken_on, cards.submitted_on), cards.tailor_id, cards.cmt_vendor_id,
    case when cards.cmt_vendor_id is null then cards.wage_rate else cards.cmt_rate end,
    cards.submitted_on, case when cards.submitted_on is not null then coalesce(cards.submitted_at, cards.created_at) end,
    cards.submitted_on is not null and coalesce(cards.submitted_incomplete, false),
    case when cards.submitted_incomplete then left(nullif(trim(cards.remaining_notes), ''), 500) end,
    case when cards.submitted_incomplete and cards.remaining_delivered_on is not null
      then greatest(cards.remaining_delivered_on, cards.submitted_on) end,
    coalesce(cards.print_count, 0), case when cards.is_closed then cards.payroll_line_id end, cards.is_closed, cards.created_at
  from pg_temp.old_cards as cards
  join pg_temp.old_sizes as old on old.id = cards.size_id
  join public.sizes
    on sizes.brand_id = write_doubleco_cards.brand_id and sizes.archived_at is null and lower(sizes.name) = lower(trim(old.name));

  insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
  select write_doubleco_cards.brand_id, kept.id, results.id, cards.quantity
  from pg_temp.old_cards as cards
  join public.sewing_cards as kept on kept.id = cards.id
  join public.cutting_results as results
    on results.product_model_id = kept.product_model_id and results.size_id = kept.size_id;

  insert into public.document_numbers as numbers (brand_id, prefix, period, last_number)
  select write_doubleco_cards.brand_id, 'KJ', split_part(cards.number, '-', 2), max(split_part(cards.number, '-', 3)::integer)
  from pg_temp.old_cards as cards
  group by split_part(cards.number, '-', 2)
  on conflict on constraint document_numbers_pkey
  do update set last_number = greatest(numbers.last_number, excluded.last_number);
end
$$;

create function private.find_order_differences(brand_id uuid) returns setof text
language plpgsql stable set search_path = ''
as $$
begin
  return query
  select old.number
  from pg_temp.old_orders as old
  left join pg_temp.old_fabrics as combined
    on combined.id = old.fabric_combination_id and old.fabric_combination_id <> old.fabric_id
  left join public.work_orders as kept on kept.id = old.id and kept.brand_id = find_order_differences.brand_id
  left join public.product_models as models on models.work_order_id = kept.id and models.voided_at is null
  where (
    old.sequence_number, old.repeat_no, old.ordered_on, old.change_status is not distinct from 'changed',
    private.clean_text(old.additional_info), upper(private.clean_text(old.pattern_code)),
    private.find_moved_fabric(find_order_differences.brand_id, combined.code, combined.name), old.is_cut,
    (
      select array_agg(lower(trim(sizes.name)) order by lower(trim(sizes.name)))
      from pg_temp.old_order_sizes as chosen join pg_temp.old_sizes as sizes on sizes.id = chosen.size_id
      where chosen.work_order_id = old.id
    )
  ) is distinct from (
    kept.sequence_number, kept.repeat_number, kept.ordered_on, kept.change_note is not null, kept.note, kept.pattern_code,
    (select chosen.fabric_id from public.work_order_combinations as chosen where chosen.work_order_id = kept.id),
    models.id is not null and (models.sequence_number, models.repeat_number, models.code)
      = (kept.sequence_number, kept.repeat_number, kept.code),
    (
      select array_agg(lower(sizes.name) order by lower(sizes.name))
      from public.work_order_sizes as chosen join public.sizes on sizes.id = chosen.size_id
      where chosen.work_order_id = kept.id
    )
  );
end
$$;

create or replace function private.compare_with_doubleco(brand_id uuid) returns table (kind text, name text)
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
begin
  return query
  select 'balance_differs', workers.code
  from pg_temp.old_workers as workers
  where private.advance_balance(workers.id) <> (
    select coalesce(sum(
      case when advances.entry_type in ('opening_balance', 'advance') then advances.amount else -advances.amount end
    ), 0)
    from pg_temp.old_advances as advances where advances.tailor_id = workers.id
  )
  union all
  select 'slip_differs', to_char(old.pay_on, 'YYYY-MM-DD') || ' ' || workers.code
  from pg_temp.old_slips as old
  join pg_temp.old_workers as workers on workers.id = old.tailor_id
  left join public.wage_payments as slips on slips.id = old.id
  left join lateral (
    select
      coalesce(sum(items.amount) filter (where items.kind = 'card'), 0) as cards,
      coalesce(sum(items.amount) filter (where items.kind = 'addition'), 0) as additions,
      coalesce(sum(items.amount) filter (where items.kind = 'deduction'), 0) as deductions,
      coalesce(sum(items.amount) filter (where items.kind = 'advance'), 0) as advances
    from private.pay_items as items where items.wage_payment_id = slips.id
  ) as kept on true
  where old.is_closed and (
    old.gross_wage, old.addition_total, old.deduction_total, old.new_advance_total,
    old.gross_wage + old.addition_total - old.deduction_total - old.advance_repayment + old.new_advance_total
  ) is distinct from (kept.cards, kept.additions, kept.deductions, kept.advances, slips.transfer_amount)
  union all
  select 'open_wage_differs', workers.code
  from pg_temp.old_workers as workers
  where (
    select coalesce(sum(items.amount), 0) from private.pay_items as items
    where items.worker_id = workers.id and items.kind = 'card' and items.wage_payment_id is null
  ) <> (
    select coalesce(sum(cards.quantity * cards.wage_rate), 0) from pg_temp.old_cards as cards
    where cards.tailor_id = workers.id and cards.submitted_on is not null and not cards.is_closed
  )
  union all
  select 'cards_differ', cards.number
  from pg_temp.old_cards as cards
  left join private.sewing_card_details as kept on kept.id = cards.id
  where (cards.quantity, cards.submitted_on) is distinct from (kept.quantity, kept.handed_in_on)
  union all
  select 'card_wage_differs', cards.number
  from public.sewing_cards as cards
  join pg_temp.old_cards as old on old.id = cards.id
  where cards.wage_payment_id is null
    and cards.wage_rate is distinct from
      private.sewing_wage_on(cards.product_model_id, cards.sewing_workshop_id, cards.taken_on)
  union all
  select 'order_differs', orders.number
  from private.find_order_differences(compare_with_doubleco.brand_id) as orders (number)
  union all
  select 'cut_differs', models.code
  from public.product_models as models
  join pg_temp.old_orders as orders on orders.model_id = models.id
  join pg_temp.old_cuts as cuts on cuts.work_order_id = orders.id
  group by models.id, models.code
  having sum(cuts.cut_quantity) <> (
    select coalesce(sum(results.quantity), 0) from public.cutting_results as results where results.product_model_id = models.id
  );
end
$$;

create or replace function private.move_doubleco(brand_id uuid, data jsonb, keep boolean) returns public.move_result
language plpgsql set search_path = ''
as $$
declare
  result public.move_result;
begin
  begin
    perform set_config('app.reason', 'Pindahan dari Doubleco', true);
    perform private.read_doubleco(move_doubleco.data);
    select coalesce(jsonb_agg(problem order by problem.kind, problem.name), '[]') into result.problems
    from private.find_doubleco_problems(move_doubleco.brand_id) as problem;

    if result.problems = '[]' then
      perform private.write_doubleco_masters(move_doubleco.brand_id);
      perform private.write_doubleco_wages(move_doubleco.brand_id);
      perform private.write_doubleco_orders(move_doubleco.brand_id);
      perform private.write_doubleco_cards(move_doubleco.brand_id);
      select coalesce(jsonb_agg(problem order by problem.kind, problem.name), '[]') into result.problems
      from private.compare_with_doubleco(move_doubleco.brand_id) as problem;
      result.moved := jsonb_build_object(
        'workers', (select count(*) from pg_temp.old_workers),
        'models', (select count(*) from pg_temp.old_orders as orders where orders.is_cut),
        'work_orders', (select count(*) from pg_temp.old_orders),
        'uncut_orders', (select count(*) from pg_temp.old_orders as orders where not orders.is_cut),
        'cards', (select count(*) from pg_temp.old_cards),
        'cards_at_sewers', (select count(*) from pg_temp.old_cards as cards where cards.submitted_on is null),
        'slips', (select count(*) from pg_temp.old_slips as slips where slips.is_closed),
        'adjustments', (select count(*) from pg_temp.old_additions),
        'cash_advances', (select count(*) from pg_temp.old_advances)
      );
      result.left_behind := jsonb_build_object(
        'cancelled_orders', jsonb_array_length(coalesce(nullif(data -> 'work_orders', 'null'), '[]'))
          - (select count(*) from pg_temp.old_orders),
        'cancelled_cards', jsonb_array_length(coalesce(nullif(data -> 'sewing_cards', 'null'), '[]'))
          - (select count(*) from pg_temp.old_cards),
        'inspections', jsonb_array_length(coalesce(nullif(data -> 'inspections', 'null'), '[]')),
        'undecided_deductions', jsonb_array_length(coalesce(nullif(data -> 'deduction_proposals', 'null'), '[]'))
      );
    end if;
    if not move_doubleco.keep or result.problems <> '[]' then
      raise exception 'Nothing is kept' using errcode = 'DB001';
    end if;
  exception when sqlstate 'DB001' then null;
  end;
  return result;
end
$$;

revoke execute on all functions in schema private from public, anon;
