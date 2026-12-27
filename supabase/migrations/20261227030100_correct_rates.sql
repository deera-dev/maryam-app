alter table public.sewing_cards
  add column corrected_rate bigint check (corrected_rate between 1 and 10000000),
  add column corrected_on date;
alter table public.finishing_work_logs
  add column corrected_rate bigint check (corrected_rate between 1 and 10000000),
  add column corrected_on date;
create index sewing_cards_corrected_idx on public.sewing_cards (brand_id) where corrected_on is not null;
create index finishing_work_logs_corrected_idx on public.finishing_work_logs (brand_id) where corrected_on is not null;

create table public.wage_corrections (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  sewing_card_id uuid,
  finishing_work_log_id uuid references public.finishing_work_logs (id),
  wage_payment_id uuid not null,
  amount bigint not null check (amount <> 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  check (num_nonnulls(sewing_card_id, finishing_work_log_id) = 1),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (sewing_card_id) references public.sewing_cards (id),
  foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id)
);
create index wage_corrections_brand_id_idx on public.wage_corrections (brand_id);
create index wage_corrections_model_idx on public.wage_corrections (product_model_id, brand_id);
create index wage_corrections_card_idx on public.wage_corrections (sewing_card_id);
create index wage_corrections_log_idx on public.wage_corrections (finishing_work_log_id);
create index wage_corrections_slip_idx on public.wage_corrections (wage_payment_id, brand_id);
create index wage_corrections_created_by_idx on public.wage_corrections (created_by);

alter table public.wage_corrections enable row level security;
grant select on public.wage_corrections to authenticated;
create policy "payers read wage corrections of their brands" on public.wage_corrections for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create trigger write_audit_log after insert or update or delete on public.wage_corrections
for each row execute function private.write_audit_log('product_model_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('sewing_cards', 'corrected_rate', 'view_salary'),
  ('finishing_work_logs', 'corrected_rate', 'view_salary'),
  ('wage_corrections', 'wage_payment_id', 'view_salary'),
  ('wage_corrections', 'amount', 'view_salary');
insert into private.history_parents (child_table, parent_table, roles) values
  ('wage_corrections', 'product_models', '{sewing,finance}');
insert into private.history_tables (table_name, place, parts) values
  ('wage_corrections', 'detail', '{sewing}');

create view private.wage_correction_dues as
  select
    corrected.brand_id,
    corrected.worker_id,
    md5('correction' || corrected.source_id)::uuid as id,
    corrected.product_model_id,
    corrected.sewing_card_id,
    corrected.finishing_work_log_id,
    corrected.corrected_on,
    corrected.title,
    corrected.detail,
    corrected.difference - settled.amount as amount
  from (
    select
      cards.brand_id, cards.worker_id, cards.id as source_id, cards.product_model_id,
      cards.id as sewing_card_id, null::uuid as finishing_work_log_id, cards.corrected_on,
      cards.number as title,
      concat_ws(' ', models.code, sizes.name) as detail,
      (coalesce(cards.corrected_rate, cards.wage_rate) - cards.wage_rate) * (
        select sum(parts.quantity) from public.sewing_card_items as parts where parts.sewing_card_id = cards.id
      ) as difference
    from public.sewing_cards as cards
    join public.product_models as models on models.id = cards.product_model_id
    join public.sizes on sizes.id = cards.size_id
    where cards.corrected_on is not null and cards.worker_id is not null and cards.voided_at is null
    union all
    select
      logs.brand_id, logs.worker_id, logs.id, logs.product_model_id,
      null::uuid, logs.id, logs.corrected_on,
      tasks.name,
      models.code,
      (coalesce(logs.corrected_rate, logs.rate) - logs.rate) * logs.quantity
    from public.finishing_work_logs as logs
    join public.product_models as models on models.id = logs.product_model_id
    join public.finishing_tasks as tasks on tasks.id = logs.finishing_task_id
    where logs.corrected_on is not null and logs.voided_at is null
  ) as corrected
  cross join lateral (
    select coalesce(sum(corrections.amount), 0)::bigint as amount
    from public.wage_corrections as corrections
    where corrections.sewing_card_id = corrected.sewing_card_id
      or corrections.finishing_work_log_id = corrected.finishing_work_log_id
  ) as settled
  where corrected.difference <> settled.amount;

do $$
begin
  execute 'create or replace view private.pay_items with (security_invoker = true) as '
    || rtrim(pg_get_viewdef('private.pay_items'::regclass), ';')
    || $items$
      union all
      select
        settled.brand_id, slips.worker_id,
        (case when settled.amount < 0 then 'wage_correction_deduction' else 'wage_correction' end)::public.pay_item_kind,
        settled.id, slips.pays_on, abs(settled.amount), settled.created_at, settled.wage_payment_id,
        coalesce(cards.number, tasks.name), concat_ws(' ', models.code, sizes.name),
        null::integer, null::bigint, null::date
      from public.wage_corrections as settled
      join public.wage_payments as slips on slips.id = settled.wage_payment_id
      join public.product_models as models on models.id = settled.product_model_id
      left join public.sewing_cards as cards on cards.id = settled.sewing_card_id
      left join public.sizes on sizes.id = cards.size_id
      left join public.finishing_work_logs as logs on logs.id = settled.finishing_work_log_id
      left join public.finishing_tasks as tasks on tasks.id = logs.finishing_task_id
      union all
      select
        dues.brand_id, dues.worker_id,
        (case when dues.amount < 0 then 'wage_correction_deduction' else 'wage_correction' end)::public.pay_item_kind,
        dues.id, dues.corrected_on, abs(dues.amount)::bigint, dues.corrected_on::timestamptz, null::uuid,
        dues.title, dues.detail, null::integer, null::bigint, null::date
      from private.wage_correction_dues as dues
    $items$;

  execute 'create or replace view private.product_model_costs as '
    || replace(
      replace(
        rtrim(pg_get_viewdef('private.product_model_costs'::regclass), ';'),
        'parts.quantity * cards.wage_rate', 'parts.quantity * coalesce(cards.corrected_rate, cards.wage_rate)'
      ),
      'logs.quantity * logs.rate', 'logs.quantity * coalesce(logs.corrected_rate, logs.rate)'
    );
  if pg_get_viewdef('private.product_model_costs'::regclass) !~* 'coalesce\(cards.corrected_rate'
    or pg_get_viewdef('private.product_model_costs'::regclass) !~* 'coalesce\(logs.corrected_rate' then
    raise exception 'The view of the costs changed';
  end if;
end
$$;

create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := patch_function.target::regprocedure;
  definition text := pg_get_functiondef(found_function);
begin
  for place in 1 .. array_length(patch_function.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The function % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  if patch_function.is_replaced then
    execute 'drop function ' || found_function;
  end if;
  execute definition;
end
$$;

select private.patch_function('private.due_items(uuid, date)', array[
  ['''cutting'', ''addition'')', '''cutting'', ''addition'', ''wage_correction'')'],
  ['''cutting_deduction'')', '''cutting_deduction'', ''wage_correction_deduction'')']
]);
select private.patch_function('private.open_pay_lines(uuid, date)', array[
  ['items.kind = ''addition''', 'items.kind in (''addition'', ''wage_correction'')'],
  ['''cutting_deduction'')', '''cutting_deduction'', ''wage_correction_deduction'')']
]);
select private.patch_function('private.close_pay_line(uuid, uuid, date)', array[
  ['''cutting_deduction'')', '''cutting_deduction'', ''wage_correction_deduction'')'],
  [
    '  update public.pay_adjustments as adjustments set wage_payment_id = slip_id',
    '  insert into public.wage_corrections (
    brand_id, product_model_id, sewing_card_id, finishing_work_log_id, wage_payment_id, amount
  )
  select
    dues.brand_id, dues.product_model_id, dues.sewing_card_id, dues.finishing_work_log_id, slip_id, dues.amount
  from private.wage_correction_dues as dues
  where dues.brand_id = close_pay_line.brand_id and dues.id = any (line.item_ids);
  update public.pay_adjustments as adjustments set wage_payment_id = slip_id'
  ]
]);
select private.patch_function('public.void_wage_payment(uuid, text)', array[
  [
    'update public.sewing_cards as cards set wage_payment_id = null',
    'delete from public.wage_corrections as corrections where corrections.wage_payment_id = slip.id;
  update public.sewing_cards as cards set wage_payment_id = null, corrected_rate = null'
  ],
  [
    'update public.finishing_work_logs as logs set wage_payment_id = null',
    'update public.finishing_work_logs as logs set wage_payment_id = null, corrected_rate = null'
  ]
]);
select private.patch_function('public.get_product_costs(uuid)', array[
  ['logs.quantity * logs.rate', 'logs.quantity * coalesce(logs.corrected_rate, logs.rate)']
]);
drop function private.patch_function(text, text[][], boolean);

create function private.require_free_day(effective_from date, new_start date, is_known boolean, is_taken boolean) returns date
language plpgsql immutable set search_path = ''
as $$
begin
  if require_free_day.is_known is not true then
    raise exception 'These rates are gone' using errcode = 'WG003';
  end if;
  if require_free_day.new_start is distinct from require_free_day.effective_from and require_free_day.is_taken then
    raise exception 'Other rates start on this day' using errcode = 'WG004';
  end if;
  return require_free_day.new_start;
end
$$;

create function private.right_sewing_wages(brand_id uuid, since date, product_model_id uuid default null) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(
    cards.id, private.sewing_wage_on(cards.product_model_id, cards.sewing_workshop_id, cards.taken_on)
  ), '{}')
  from public.sewing_cards as cards
  where cards.brand_id = right_sewing_wages.brand_id
    and cards.wage_payment_id is not null and cards.voided_at is null and not cards.is_past
    and (cards.taken_on >= right_sewing_wages.since or right_sewing_wages.since is null)
    and (right_sewing_wages.product_model_id is null or cards.product_model_id = right_sewing_wages.product_model_id)
$$;

create function private.correct_paid_cards(before jsonb, after jsonb) returns void
language sql set search_path = ''
as $$
  update public.sewing_cards as cards
  set corrected_rate = changed.rate, corrected_on = (now() at time zone 'Asia/Jakarta')::date
  from (
    select after_rates.key::uuid as id, after_rates.value::bigint as rate
    from jsonb_each_text(correct_paid_cards.after) as after_rates
    where after_rates.value is not null
      and after_rates.value is distinct from correct_paid_cards.before ->> after_rates.key
  ) as changed
  where cards.id = changed.id and coalesce(cards.corrected_rate, cards.wage_rate) <> changed.rate
$$;

create function public.correct_wage_rates(
  brand_id uuid,
  effective_from date,
  new_start date,
  easy bigint,
  medium bigint,
  hard bigint,
  reason text,
  sewing_workshop_id uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  since date := least(correct_wage_rates.effective_from, correct_wage_rates.new_start);
  before jsonb;
begin
  perform private.require_brand(correct_wage_rates.brand_id, '{}');
  perform private.require_reason(correct_wage_rates.reason);
  perform from public.wage_rates as rates
  where rates.brand_id = correct_wage_rates.brand_id
    and rates.sewing_workshop_id is not distinct from correct_wage_rates.sewing_workshop_id
  for update;
  perform private.require_free_day(
    correct_wage_rates.effective_from, correct_wage_rates.new_start,
    bool_or(rates.effective_from = correct_wage_rates.effective_from),
    bool_or(rates.effective_from = correct_wage_rates.new_start)
  )
  from public.wage_rates as rates
  where rates.brand_id = correct_wage_rates.brand_id
    and rates.sewing_workshop_id is not distinct from correct_wage_rates.sewing_workshop_id;

  before := private.right_sewing_wages(correct_wage_rates.brand_id, since);
  update public.wage_rates as rates set
    effective_from = correct_wage_rates.new_start,
    amount = case rates.level
      when 'easy' then correct_wage_rates.easy
      when 'medium' then correct_wage_rates.medium
      else correct_wage_rates.hard
    end
  where rates.brand_id = correct_wage_rates.brand_id
    and rates.sewing_workshop_id is not distinct from correct_wage_rates.sewing_workshop_id
    and rates.effective_from = correct_wage_rates.effective_from;
  perform private.correct_paid_cards(before, private.right_sewing_wages(correct_wage_rates.brand_id, since));
end
$$;

drop function public.save_model_wage(uuid, public.wage_level, bigint, uuid, uuid);
create function public.save_model_wage(
  product_model_id uuid,
  level public.wage_level,
  own_wage bigint,
  draft_id uuid default null,
  editing_key uuid default null,
  corrects_paid boolean default false
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  before jsonb := '{}';
begin
  select * into model from public.product_models as models
  where models.id = save_model_wage.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{}');

  insert into public.product_model_wages as wages (brand_id, product_model_id, level, own_wage)
  values (model.brand_id, model.id, save_model_wage.level, save_model_wage.own_wage)
  on conflict on constraint product_model_wages_product_model_id_key do update
  set level = excluded.level, own_wage = excluded.own_wage;

  perform private.refresh_card_wages(model.brand_id, model.id);
  if save_model_wage.corrects_paid then
    perform private.correct_paid_cards(before, private.right_sewing_wages(model.brand_id, null, model.id));
  end if;
  perform private.finish_draft(save_model_wage.draft_id, save_model_wage.editing_key);
end
$$;

create function public.correct_finishing_rate(
  finishing_rate_id uuid,
  new_start date,
  amount bigint,
  reason text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  rate public.finishing_rates;
  since date;
  before jsonb;
begin
  select * into rate from public.finishing_rates
  where finishing_rates.id = correct_finishing_rate.finishing_rate_id for update;
  perform private.require_brand(rate.brand_id, '{}');
  perform private.require_reason(correct_finishing_rate.reason);
  perform private.require_free_day(
    rate.effective_from, correct_finishing_rate.new_start, true,
    exists (
      select from public.finishing_rates as others
      where others.finishing_task_id = rate.finishing_task_id
        and others.product_model_id is not distinct from rate.product_model_id
        and others.effective_from = correct_finishing_rate.new_start
    )
  );
  since := least(rate.effective_from, correct_finishing_rate.new_start);
  before := private.right_finishing_wages(rate, since);
  update public.finishing_rates as current_rate set
    effective_from = correct_finishing_rate.new_start,
    amount = correct_finishing_rate.amount
  where current_rate.id = rate.id;

  update public.finishing_work_logs as logs
  set corrected_rate = changed.rate, corrected_on = (now() at time zone 'Asia/Jakarta')::date
  from (
    select after_rates.key::uuid as id, after_rates.value::bigint as rate
    from jsonb_each_text(private.right_finishing_wages(rate, since)) as after_rates
    where after_rates.value is not null and after_rates.value is distinct from before ->> after_rates.key
  ) as changed
  where logs.id = changed.id and coalesce(logs.corrected_rate, logs.rate) <> changed.rate;
end
$$;

create function private.right_finishing_wages(rate public.finishing_rates, since date) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(logs.id, (
    select right_rate.amount
    from private.finishing_rate_on(logs.finishing_task_id, logs.product_model_id, logs.worked_on) as right_rate
  )), '{}')
  from public.finishing_work_logs as logs
  where logs.finishing_task_id = rate.finishing_task_id
    and (rate.product_model_id is null or logs.product_model_id = rate.product_model_id)
    and logs.wage_payment_id is not null and logs.voided_at is null
    and logs.worked_on >= right_finishing_wages.since
$$;

create function public.correct_cutting_rates(
  brand_id uuid,
  effective_from date,
  new_start date,
  rates jsonb,
  reason text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  since date := least(correct_cutting_rates.effective_from, correct_cutting_rates.new_start);
  first_day date := private.cutting_pay_starts_on(correct_cutting_rates.brand_id);
  before jsonb;
begin
  perform private.require_brand(correct_cutting_rates.brand_id, '{}');
  perform private.require_reason(correct_cutting_rates.reason);
  if jsonb_array_length(correct_cutting_rates.rates) = 0 then
    raise exception 'There are no rates here' using errcode = 'CW001';
  end if;
  perform from public.cutting_rates as kept where kept.brand_id = correct_cutting_rates.brand_id for update;
  perform private.require_free_day(
    correct_cutting_rates.effective_from, correct_cutting_rates.new_start,
    bool_or(kept.effective_from = correct_cutting_rates.effective_from),
    bool_or(kept.effective_from = correct_cutting_rates.new_start)
  )
  from public.cutting_rates as kept where kept.brand_id = correct_cutting_rates.brand_id;
  if correct_cutting_rates.new_start < first_day
    or correct_cutting_rates.effective_from = first_day and correct_cutting_rates.new_start <> first_day then
    raise exception 'Cutting is paid here from the first rates on' using errcode = 'CW004';
  end if;

  before := private.right_cutting_rates(correct_cutting_rates.brand_id, since);
  delete from public.cutting_rates as gone
  where gone.brand_id = correct_cutting_rates.brand_id
    and gone.effective_from = correct_cutting_rates.effective_from
    and not exists (
      select from jsonb_to_recordset(correct_cutting_rates.rates) as typed (spreads integer)
      where typed.spreads = gone.spreads
    );
  update public.cutting_rates as moved set effective_from = correct_cutting_rates.new_start
  where moved.brand_id = correct_cutting_rates.brand_id
    and moved.effective_from = correct_cutting_rates.effective_from
    and moved.effective_from <> correct_cutting_rates.new_start;
  insert into public.cutting_rates as saved (brand_id, spreads, amount, effective_from)
  select correct_cutting_rates.brand_id, typed.spreads, typed.amount, correct_cutting_rates.new_start
  from jsonb_to_recordset(correct_cutting_rates.rates) as typed (spreads integer, amount bigint)
  on conflict on constraint cutting_rates_day_key do update set amount = excluded.amount
  where saved.amount <> excluded.amount;

  perform private.refresh_cutting_wages(correct_cutting_rates.brand_id);
  update public.cutting_wages as wages set rate = changed.rate
  from (
    select after_rates.key::uuid as id, after_rates.value::bigint as rate
    from jsonb_each_text(private.right_cutting_rates(correct_cutting_rates.brand_id, since)) as after_rates
    where after_rates.value is not null and after_rates.value is distinct from before ->> after_rates.key
  ) as changed
  where wages.id = changed.id and wages.rate is distinct from changed.rate;
end
$$;

create function private.right_cutting_rates(brand_id uuid, since date) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_object_agg(
    wages.id, private.cutting_rate_on(wages.brand_id, wages.spreads, models.cut_on)
  ), '{}')
  from public.cutting_wages as wages
  join public.product_models as models on models.id = wages.product_model_id
  where wages.brand_id = right_cutting_rates.brand_id
    and not wages.has_own_rate
    and models.cut_on >= right_cutting_rates.since
$$;

drop function public.list_finishing_rates(
  uuid, text, uuid[], public.finishing_rate_scope[], uuid, public.amount_sort, uuid, integer
);
create function public.list_finishing_rates(
  brand_id uuid,
  search text default '',
  only_task_ids uuid[] default '{}',
  only_scopes public.finishing_rate_scope[] default '{}',
  only_model_id uuid default null,
  sort public.amount_sort default 'name',
  after_id uuid default null,
  page_size integer default 30,
  with_past boolean default false
) returns table (
  id uuid,
  finishing_task_id uuid,
  task_name text,
  product_model_id uuid,
  model_code text,
  amount bigint,
  effective_from date,
  is_upcoming boolean,
  is_past boolean
)
language sql stable set search_path = ''
as $$
  with shown as (
    select distinct on (rates.finishing_task_id, rates.product_model_id, rates.effective_from > days.today, later.place)
      rates.*,
      rates.effective_from > days.today as is_upcoming,
      exists (
        select from public.finishing_rates as later_rates
        where later_rates.finishing_task_id = rates.finishing_task_id
          and later_rates.product_model_id is not distinct from rates.product_model_id
          and later_rates.effective_from > rates.effective_from and later_rates.effective_from <= days.today
      ) as is_past,
      tasks.name as task_name,
      tasks.sort_order,
      models.code as model_code
    from (select (now() at time zone 'Asia/Jakarta')::date as today) as days
    cross join public.finishing_rates as rates
    cross join lateral (
      select case when rates.effective_from > days.today or list_finishing_rates.with_past then rates.effective_from end as place
    ) as later
    join public.finishing_tasks as tasks on tasks.id = rates.finishing_task_id
    left join public.product_models as models on models.id = rates.product_model_id
    where rates.brand_id = list_finishing_rates.brand_id
      and tasks.archived_at is null
      and models.voided_at is null
    order by
      rates.finishing_task_id, rates.product_model_id, rates.effective_from > days.today, later.place,
      rates.effective_from desc
  ), sorted as (
    select
      shown.*,
      case when sort = 'amount' then -coalesce(shown.amount, 0) else 0 end as number_key,
      case sort
        when 'newest' then -extract(epoch from shown.effective_from)
        when 'oldest' then extract(epoch from shown.effective_from)
        else 0
      end as day_key,
      coalesce(shown.model_code, '') as model_key,
      case when shown.is_upcoming or shown.is_past then extract(epoch from shown.effective_from) else 0 end as time_key
    from shown
    where shown.amount is not null or shown.is_upcoming
  )
  select
    sorted.id, sorted.finishing_task_id, sorted.task_name, sorted.product_model_id, sorted.model_code,
    sorted.amount, sorted.effective_from, sorted.is_upcoming, sorted.is_past
  from sorted
  where concat_ws(' ', sorted.task_name, sorted.model_code) ilike private.search_pattern(list_finishing_rates.search)
    and (cardinality(only_task_ids) = 0 or sorted.finishing_task_id = any (only_task_ids))
    and (
      cardinality(only_scopes) = 0
      or (case when sorted.product_model_id is null then 'base' else 'model' end)::public.finishing_rate_scope
        = any (only_scopes)
    )
    and (only_model_id is null or sorted.product_model_id = only_model_id)
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.model_key, sorted.sort_order, sorted.time_key, sorted.id) > (
        select
          last_seen.number_key, last_seen.day_key, last_seen.model_key, last_seen.sort_order, last_seen.time_key,
          last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.model_key, sorted.sort_order, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.correct_wage_rates, public.save_model_wage, public.correct_finishing_rate, public.correct_cutting_rates,
  public.list_finishing_rates
from public, anon;
grant execute on function
  public.correct_wage_rates, public.save_model_wage, public.correct_finishing_rate, public.correct_cutting_rates,
  public.list_finishing_rates
to authenticated;
