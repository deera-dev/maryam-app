create type public.daily_summary_part as enum ('sales', 'orders', 'production', 'cash', 'adjustments');
create type public.daily_summary_line as enum (
  'sales',
  'sales_returns',
  'sales_orders',
  'pieces_cut',
  'pieces_sewn',
  'pieces_finished',
  'money_in',
  'money_out',
  'wage_additions',
  'wage_deductions',
  'wage_voids',
  'salary_additions',
  'salary_deductions',
  'salary_voids'
);

alter table public.brand_settings
  add column daily_summary_parts public.daily_summary_part[] not null
    default '{sales,orders,production,cash,adjustments}',
  alter column daily_notification_time set default '20:00';
update public.brand_settings set daily_notification_time = '20:00' where daily_notification_time is null;
alter table public.brand_settings
  add constraint brand_settings_daily_summary_has_parts
    check (daily_notification_time is null or cardinality(daily_summary_parts) > 0);

grant update (daily_summary_parts) on public.brand_settings to authenticated;
insert into private.draft_forms (form_name) values ('daily_summary');

create function public.save_daily_summary(
  brand_id uuid,
  parts public.daily_summary_part[],
  send_time time default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.brand_settings as settings set
    daily_notification_time = save_daily_summary.send_time,
    daily_summary_parts = save_daily_summary.parts
  where settings.brand_id = save_daily_summary.brand_id;
  perform private.require_change(found);
  perform private.finish_draft(save_daily_summary.draft_id, save_daily_summary.editing_key);
end
$$;

create function private.is_on_day(moment timestamptz, day date) returns boolean
language sql immutable set search_path = ''
as $$
  select moment >= day::timestamp at time zone 'Asia/Jakarta'
    and moment < (day + 1)::timestamp at time zone 'Asia/Jakarta'
$$;

create function private.daily_goods(brand_id uuid, day date) returns table (
  part public.daily_summary_part,
  line public.daily_summary_line,
  quantity integer,
  amount bigint
)
language sql stable security definer set search_path = ''
as $$
  select
    'sales'::public.daily_summary_part, 'sales'::public.daily_summary_line,
    count(*)::integer, coalesce(sum(sales.total), 0)::bigint
  from public.sales
  where sales.brand_id = daily_goods.brand_id
    and sales.voided_at is null
    and private.is_on_day(sales.created_at, daily_goods.day)
  union all
  select 'sales', 'sales_returns', count(*)::integer, coalesce(sum(returns.total), 0)::bigint
  from public.sales_returns as returns
  where returns.brand_id = daily_goods.brand_id
    and returns.voided_at is null
    and private.is_on_day(returns.created_at, daily_goods.day)
  union all
  select 'orders', 'sales_orders', count(*)::integer, coalesce(sum(totals.total_price), 0)::bigint
  from public.sales_orders as orders
  join private.sales_order_totals as totals on totals.id = orders.id
  where orders.brand_id = daily_goods.brand_id
    and orders.voided_at is null
    and orders.ordered_on = daily_goods.day
  union all
  select 'production', 'pieces_cut', coalesce(sum(results.quantity), 0)::integer, null
  from public.product_models as models
  join public.cutting_results as results on results.product_model_id = models.id
  where models.brand_id = daily_goods.brand_id
    and models.voided_at is null
    and models.cut_on = daily_goods.day
  union all
  select 'production', 'pieces_sewn', coalesce(sum(items.quantity), 0)::integer, null
  from public.sewing_cards as cards
  join public.sewing_card_items as items on items.sewing_card_id = cards.id
  where cards.brand_id = daily_goods.brand_id
    and cards.voided_at is null
    and cards.handed_in_on = daily_goods.day
  union all
  select 'production', 'pieces_finished', coalesce(sum(items.quantity), 0)::integer, null
  from public.finishing_batches as batches
  join public.finishing_batch_items as items on items.finishing_batch_id = batches.id
  where batches.brand_id = daily_goods.brand_id
    and batches.voided_at is null
    and private.is_on_day(batches.created_at, daily_goods.day)
$$;

create function private.daily_adjustments(brand_id uuid, day date) returns table (
  part public.daily_summary_part,
  line public.daily_summary_line,
  quantity integer,
  amount bigint
)
language sql stable security definer set search_path = ''
as $$
  with adjustments as (
    select 'wage' as payment, wage.direction, wage.amount, wage.created_at, wage.voided_at
    from public.pay_adjustments as wage
    where wage.brand_id = daily_adjustments.brand_id
      and wage.brand_id in (select private.brand_ids_with_role('{sewing,finance}'))
    union all
    select 'salary', salary.direction, salary.amount, salary.created_at, salary.voided_at
    from public.salary_adjustments as salary
    where salary.brand_id = daily_adjustments.brand_id
      and salary.brand_id in (select private.salary_brand_ids())
  ), counted as (
    select
      adjustments.payment || case adjustments.direction when 'addition' then '_additions' else '_deductions' end as line,
      adjustments.amount
    from adjustments
    where adjustments.voided_at is null and private.is_on_day(adjustments.created_at, daily_adjustments.day)
    union all
    select adjustments.payment || '_voids', adjustments.amount
    from adjustments
    where private.is_on_day(adjustments.voided_at, daily_adjustments.day)
  )
  select 'adjustments'::public.daily_summary_part, counted.line::public.daily_summary_line,
    count(*)::integer, sum(counted.amount)::bigint
  from counted
  group by counted.line
$$;

create function public.get_daily_summary(brand_id uuid, day date) returns table (
  part public.daily_summary_part,
  line public.daily_summary_line,
  quantity integer,
  amount bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  shown_parts public.daily_summary_part[] := (
    select settings.daily_summary_parts from public.brand_settings as settings
    where settings.brand_id = get_daily_summary.brand_id
  );
begin
  perform private.require_brand(get_daily_summary.brand_id, '{finance}');

  return query
  select goods.part, goods.line, goods.quantity, goods.amount
  from private.daily_goods(get_daily_summary.brand_id, get_daily_summary.day) as goods
  where goods.part = any (shown_parts) and (goods.line <> 'sales_returns' or goods.quantity > 0);

  if 'cash' = any (shown_parts) and get_daily_summary.brand_id in (select private.money_brand_ids()) then
    return query
    select 'cash'::public.daily_summary_part, flows.line::public.daily_summary_line, null::integer, flows.amount
    from (
      select sum(balances.money_in)::bigint as money_in, -sum(balances.money_out)::bigint as money_out
      from public.get_cash_balances(get_daily_summary.brand_id, get_daily_summary.day, get_daily_summary.day)
        as balances
    ) as totals
    cross join lateral (values
      ('money_in', coalesce(totals.money_in, 0)), ('money_out', coalesce(totals.money_out, 0))
    ) as flows (line, amount);
  end if;

  if 'adjustments' = any (shown_parts) then
    return query
    select changes.part, changes.line, changes.quantity, changes.amount
    from private.daily_adjustments(get_daily_summary.brand_id, get_daily_summary.day) as changes
    order by changes.line;
  end if;
end
$$;

create table private.brand_daily_summaries (
  brand_id uuid not null references public.brands (id),
  day date not null,
  created_at timestamptz not null default now(),
  primary key (brand_id, day)
);

alter table private.brand_daily_summaries enable row level security;

create function private.summary_reader_ids(brand_id uuid) returns setof uuid
language sql stable set search_path = ''
as $$
  select staff.id
  from public.staff
  join public.brands on brands.company_id = staff.company_id
  where brands.id = summary_reader_ids.brand_id
    and staff.status = 'active'
    and staff.user_id is not null
    and (
      exists (select from public.company_owners as owners where owners.staff_id = staff.id)
      or exists (
        select from public.staff_brand_roles as roles
        where roles.staff_id = staff.id
          and roles.brand_id = summary_reader_ids.brand_id
          and roles.role in ('admin', 'finance')
      )
    )
$$;

create function private.tell_daily_summary(brand_id uuid, day date) returns void
language plpgsql set search_path = ''
as $$
declare
  earlier_claims text := coalesce(current_setting('request.jwt.claims', true), '');
  reader record;
begin
  for reader in
    select staff.id, staff.user_id from public.staff
    where staff.id in (select private.summary_reader_ids(tell_daily_summary.brand_id))
  loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub', reader.user_id)::text, true);

    insert into private.notifications (brand_id, staff_id, kind, summary_day, summary_counts)
    select
      tell_daily_summary.brand_id, reader.id, 'daily_summary', tell_daily_summary.day,
      coalesce(jsonb_object_agg(lines.line, lines.quantity) filter (where lines.quantity > 0), '{}')
    from public.get_daily_summary(tell_daily_summary.brand_id, tell_daily_summary.day) as lines
    having count(*) filter (where lines.quantity > 0 or lines.amount <> 0) > 0;
  end loop;

  perform set_config('request.jwt.claims', earlier_claims, true);
end
$$;

create function private.tell_due_summaries(at_time timestamptz default now()) returns void
language plpgsql set search_path = ''
as $$
declare
  clock timestamp := tell_due_summaries.at_time at time zone 'Asia/Jakarta';
  due record;
begin
  for due in
    select
      settings.brand_id,
      clock::date - case when settings.daily_notification_time < '12:00' then 1 else 0 end as day
    from public.brand_settings as settings
    join public.brands on brands.id = settings.brand_id
    where brands.archived_at is null
      and clock - (clock::date + settings.daily_notification_time) between interval '0' and interval '2 hours'
  loop
    begin
      insert into private.brand_daily_summaries (brand_id, day) values (due.brand_id, due.day)
      on conflict do nothing;
      if found then
        perform private.tell_daily_summary(due.brand_id, due.day);
      end if;
    exception when others then
      perform public.record_error(sqlstate || ': ' || sqlerrm, 'brand-daily-summary');
    end;
  end loop;
end
$$;

revoke execute on function
  private.is_on_day(timestamptz, date),
  private.daily_goods(uuid, date),
  private.daily_adjustments(uuid, date),
  private.summary_reader_ids(uuid),
  private.tell_daily_summary(uuid, date),
  private.tell_due_summaries(timestamptz)
from public, anon;
grant execute on function
  public.save_daily_summary(uuid, public.daily_summary_part[], time, uuid, uuid),
  public.get_daily_summary(uuid, date)
to authenticated;
