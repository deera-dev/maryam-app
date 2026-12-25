alter table public.product_models add column repeat_number integer not null default 1 check (repeat_number > 0);

drop index public.product_models_sequence_number_key;
create unique index product_models_sequence_number_key
on public.product_models (cutter_id, fiscal_period_id, sequence_number, repeat_number)
where voided_at is null;

create or replace function private.read_doubleco(data jsonb) returns void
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
    typed.id as model_id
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

create or replace function private.write_doubleco_cards(brand_id uuid) returns void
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
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, repeat_number, main_fabric_id, short_code, code, cut_on,
    note, created_at
  )
  select
    orders.id, write_doubleco_cards.brand_id, period_id, cutters.id, orders.sequence_number, orders.repeat_no, fabrics.id,
    fabrics.short_code,
    concat_ws(
      '_', private.model_code(orders.initials, orders.sequence_number, fabrics.short_code),
      case when orders.repeat_no > 1 then orders.repeat_no end
    ),
    orders.ordered_on, 'Dari Doubleco: ' || orders.number || to_char(orders.ordered_on, ' (DD-MM-YYYY)'), orders.created_at
  from pg_temp.old_orders as orders
  join public.cutters on cutters.brand_id = write_doubleco_cards.brand_id and cutters.initials = orders.initials
  join public.fabrics
    on fabrics.brand_id = write_doubleco_cards.brand_id
    and fabrics.short_code = private.short_code_of(orders.fabric_code);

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
