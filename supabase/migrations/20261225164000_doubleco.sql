alter table public.sewing_cards add column is_past boolean not null default false;

create type public.move_result as (problems jsonb, moved jsonb, left_behind jsonb);

create function private.short_code_of(old_code text) returns text
language sql immutable set search_path = ''
as $$ select rpad(upper(trim(old_code)), 3, 'X') $$;

create function private.level_of(wage_category text) returns public.wage_level
language sql immutable set search_path = ''
as $$ select (case wage_category when 'S' then 'easy' when 'M' then 'medium' when 'L' then 'hard' end)::public.wage_level $$;

create function private.read_doubleco(data jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  drop table if exists pg_temp.old_workers, pg_temp.old_workshops, pg_temp.old_rates, pg_temp.old_weeks, pg_temp.old_slips,
    pg_temp.old_additions, pg_temp.old_advances, pg_temp.old_fabrics, pg_temp.old_cutters, pg_temp.old_sizes,
    pg_temp.old_orders, pg_temp.old_cuts, pg_temp.old_cards;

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
    first_value(typed.id) over (
      partition by parts.found[1], parts.found[2]::integer order by typed.repeat_no, typed.ordered_on, typed.id
    ) as model_id
  from jsonb_to_recordset(data -> 'work_orders') as typed (
    id uuid, number text, ordered_on date, fabric_id uuid, cutter_id uuid, repeat_no integer, wage_rate bigint,
    created_at timestamptz
  )
  cross join lateral (
    select regexp_match(typed.number, '^WO_([A-Z]{1,2})-([0-9]{1,6}) ([A-Z]{2,3})(?:_[0-9]+)?$') as found
  ) as parts
  where exists (select from pg_temp.old_cuts as cuts where cuts.work_order_id = typed.id);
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

create function private.find_doubleco_problems(brand_id uuid) returns table (kind text, name text)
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
  select 'repeat_fabric', orders.initials || '-' || orders.sequence_number from pg_temp.old_orders as orders
  where orders.initials is not null
  group by orders.initials, orders.sequence_number having count(distinct orders.fabric_code) > 1
  union all
  select 'model_taken', models.code
  from public.product_models as models
  join public.cutters on cutters.id = models.cutter_id
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id and periods.ends_on is null
  join pg_temp.old_orders as orders
    on orders.id = orders.model_id and orders.initials = cutters.initials and orders.sequence_number = models.sequence_number
  where models.brand_id = find_doubleco_problems.brand_id and models.voided_at is null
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

create function private.write_doubleco_masters(brand_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  unknown_supplier_id uuid := gen_random_uuid();
  unknown_type_id uuid := gen_random_uuid();
  unknown_color_id uuid := gen_random_uuid();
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
  where exists (select from pg_temp.old_cuts as cuts where cuts.size_id = old.id) and not exists (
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

create function private.write_doubleco_cards(brand_id uuid) returns void
language plpgsql set search_path = ''
as $$
declare
  period_id uuid;
begin
  if exists (select from pg_temp.old_orders) then
    insert into public.fiscal_periods (brand_id, name, starts_on)
    select write_doubleco_cards.brand_id, to_char(min(orders.ordered_on), 'YYYY'), min(orders.ordered_on)
    from pg_temp.old_orders as orders
    on conflict do nothing;
    period_id := private.current_fiscal_period(write_doubleco_cards.brand_id);
  end if;

  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on, note, created_at
  )
  select
    first_cut.id, write_doubleco_cards.brand_id, period_id, cutters.id, first_cut.sequence_number, fabrics.id,
    fabrics.short_code, private.model_code(first_cut.initials, first_cut.sequence_number, fabrics.short_code),
    first_cut.ordered_on,
    left('Dari Doubleco: ' || (
      select string_agg(cuts.number || to_char(cuts.ordered_on, ' (DD-MM-YYYY)'), ', ' order by cuts.repeat_no, cuts.ordered_on)
      from pg_temp.old_orders as cuts where cuts.model_id = first_cut.id
    ), 500),
    first_cut.created_at
  from pg_temp.old_orders as first_cut
  join public.cutters on cutters.brand_id = write_doubleco_cards.brand_id and cutters.initials = first_cut.initials
  join public.fabrics
    on fabrics.brand_id = write_doubleco_cards.brand_id
    and fabrics.short_code = private.short_code_of(first_cut.fabric_code)
  where first_cut.id = first_cut.model_id;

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

create function private.write_doubleco_wages(brand_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.wage_payments (
    id, brand_id, worker_id, pays_on, document_number, sewing_wage, additions, deductions, repayment, new_advances,
    balance_after, paid_on, paid_at, created_at
  )
  select
    slips.id, write_doubleco_wages.brand_id, slips.tailor_id, slips.pay_on,
    format('DOUBLECO-%s-%s', to_char(slips.pay_on, 'YYMMDD'), lpad(
      (row_number() over (partition by slips.pay_on order by workers.code, slips.id))::text, 3, '0'
    )),
    slips.gross_wage, slips.addition_total, slips.deduction_total, slips.advance_repayment, slips.new_advance_total,
    (
      select coalesce(sum(
        case when advances.entry_type in ('opening_balance', 'advance') then advances.amount else -advances.amount end
      ), 0)
      from pg_temp.old_advances as advances
      where advances.tailor_id = slips.tailor_id and advances.entry_on <= slips.pay_on
    ),
    (slips.paid_at at time zone 'Asia/Jakarta')::date, slips.paid_at, slips.closed_at
  from pg_temp.old_slips as slips
  join pg_temp.old_workers as workers on workers.id = slips.tailor_id
  where slips.is_closed;

  insert into public.pay_adjustments (
    id, brand_id, worker_id, direction, amount, reason, occurred_on, wage_payment_id, created_at
  )
  select
    old.id, write_doubleco_wages.brand_id, old.tailor_id, 'addition'::public.pay_direction, old.amount,
    left(concat_ws(' ',
      case when old.sample_rate is not null then format('Sampel %s × Rp %s', old.quantity,
          translate(to_char(old.sample_rate, 'FM999,999,999'), ',', '.'))
        when old.kind = 'thr' then 'THR' when old.kind = 'bonus' then 'Bonus' else 'Tambahan' end,
      nullif(trim(old.notes), '')
    ), 200),
    case when old.is_closed then old.pay_on else least(old.pay_on, (old.created_at at time zone 'Asia/Jakarta')::date) end,
    case when old.is_closed then old.payroll_line_id end, old.created_at
  from pg_temp.old_additions as old
  union all
  select
    slips.id, write_doubleco_wages.brand_id, slips.tailor_id, 'deduction', slips.deduction_total, 'Barang rusak',
    slips.pay_on, slips.id, slips.closed_at
  from pg_temp.old_slips as slips where slips.is_closed and slips.deduction_total > 0;

  insert into public.cash_advance_movements (
    id, brand_id, worker_id, kind, amount, occurred_on, note, wage_payment_id, created_at
  )
  select
    old.id, write_doubleco_wages.brand_id, old.tailor_id,
    (case
      when old.entry_type = 'opening_balance' then 'opening'
      when old.entry_type = 'advance' and old.payroll_line_id is null
        and num_nonnulls(old.given_on, old.import_batch_id) > 0 then 'opening'
      else old.entry_type
    end)::public.cash_advance_kind,
    old.amount, old.entry_on,
    left(coalesce(nullif(trim(old.notes), ''), case when old.given_on is not null then 'Diserahkan langsung' end), 500),
    case when old.is_closed then old.payroll_line_id end, old.created_at
  from pg_temp.old_advances as old;

  insert into public.planned_repayments (brand_id, worker_id, pays_on, amount)
  select write_doubleco_wages.brand_id, slips.tailor_id, slips.pay_on, slips.advance_repayment
  from pg_temp.old_slips as slips
  where not slips.is_closed and slips.advance_repayment > 0;
end
$$;

create function private.compare_with_doubleco(brand_id uuid) returns table (kind text, name text)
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

create function private.move_doubleco(brand_id uuid, data jsonb, keep boolean) returns public.move_result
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
      perform private.write_doubleco_cards(move_doubleco.brand_id);
      select coalesce(jsonb_agg(problem order by problem.kind, problem.name), '[]') into result.problems
      from private.compare_with_doubleco(move_doubleco.brand_id) as problem;
      result.moved := jsonb_build_object(
        'workers', (select count(*) from pg_temp.old_workers),
        'models', (select count(*) from pg_temp.old_orders as orders where orders.id = orders.model_id),
        'cards', (select count(*) from pg_temp.old_cards),
        'cards_at_sewers', (select count(*) from pg_temp.old_cards as cards where cards.submitted_on is null),
        'slips', (select count(*) from pg_temp.old_slips as slips where slips.is_closed),
        'adjustments', (select count(*) from pg_temp.old_additions),
        'cash_advances', (select count(*) from pg_temp.old_advances)
      );
      result.left_behind := jsonb_build_object(
        'uncut_orders', jsonb_array_length(coalesce(nullif(data -> 'work_orders', 'null'), '[]'))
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

create function public.move_doubleco(brand_id uuid, data jsonb, keep boolean default false) returns public.move_result
language plpgsql security definer set search_path = ''
as $$
begin
  if move_doubleco.brand_id not in (select private.owned_brand_ids())
    or not private.is_developer(private.current_staff_id()) then
    raise exception 'Only the developer moves old data' using errcode = '42501';
  end if;
  return private.move_doubleco(move_doubleco.brand_id, move_doubleco.data, move_doubleco.keep);
end
$$;

create or replace function public.list_cards_to_inspect(
  brand_id uuid,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  number text,
  model_code text,
  size_name text,
  maker_code text,
  maker_name text,
  handed_in_on date,
  remaining integer,
  is_in_repair boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_cards_to_inspect.brand_id, '{sewing}');

  return query
  select
    cards.id,
    cards.number,
    cards.model_code,
    cards.size_name,
    cards.maker_code,
    cards.maker_name,
    cards.handed_in_on,
    checked.remaining,
    private.is_inspected(cards.id)
  from private.sewing_card_details as cards
  cross join lateral (
    select sum(items.remaining)::integer as remaining
    from private.inspected_items as items
    where items.sewing_card_id = cards.id
  ) as checked
  where cards.brand_id = list_cards_to_inspect.brand_id
    and cards.voided_at is null
    and cards.handed_in_on is not null
    and not exists (select from public.sewing_cards as past where past.id = cards.id and past.is_past)
    and checked.remaining > 0
    and (
      after_id is null
      or (cards.handed_in_on, cards.handed_in_at, cards.number, cards.id) > (
        select last_seen.handed_in_on, last_seen.handed_in_at, last_seen.number, last_seen.id
        from public.sewing_cards as last_seen where last_seen.id = after_id
      )
    )
  order by cards.handed_in_on, cards.handed_in_at, cards.number, cards.id
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function public.move_doubleco(uuid, jsonb, boolean) to authenticated;
