create function public.list_payroll_days(brand_id uuid, pays_on date) returns table (
  worker_id uuid,
  wage_payment_id uuid,
  level public.wage_level,
  weekday integer,
  pieces integer,
  wage bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_payroll_days.brand_id, '{sewing,finance}');

  return query
  select
    items.worker_id,
    items.wage_payment_id,
    wages.level,
    case extract(isodow from items.day) when 7 then 1 else extract(isodow from items.day) end::integer as weekday,
    sum(items.quantity)::integer,
    sum(items.amount)::bigint
  from private.pay_items as items
  join public.sewing_cards as cards on cards.id = items.id
  join public.product_model_wages as wages on wages.product_model_id = cards.product_model_id
  left join public.wage_payments as slips on slips.id = items.wage_payment_id
  where items.brand_id = list_payroll_days.brand_id
    and items.kind = 'card'
    and (
      slips.pays_on = list_payroll_days.pays_on
      or (items.wage_payment_id is null and items.day <= list_payroll_days.pays_on)
    )
  group by items.worker_id, items.wage_payment_id, wages.level, 4;
end
$$;

create function public.list_payroll_extras(brand_id uuid, pays_on date) returns table (
  id uuid,
  wage_payment_id uuid,
  kind public.pay_item_kind,
  title text,
  amount bigint
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_payroll_extras.brand_id, '{sewing,finance}');

  return query
  select items.id, items.wage_payment_id, items.kind, items.title, items.amount
  from private.pay_items as items
  join public.wage_payments as slips on slips.id = items.wage_payment_id
  where slips.brand_id = list_payroll_extras.brand_id
    and slips.pays_on = list_payroll_extras.pays_on
    and items.kind <> 'card'
  order by items.kind, items.day, items.recorded_at, items.id;
end
$$;

create function public.get_production_receipt(product_model_id uuid) returns table (
  code text,
  cut_on date,
  cutter_name text,
  fabric_names text,
  sizes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models as models
  where models.id = get_production_receipt.product_model_id;
  perform private.require_brand(model.brand_id, '{sewing,finance}');

  return query
  select
    model.code,
    model.cut_on,
    cutters.name,
    (
      select string_agg(used.name, ' + ' order by used.is_main desc, used.name)
      from (
        select fabrics.name, fabrics.id = model.main_fabric_id as is_main
        from public.cutting_results as results
        join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
        join public.fabrics on fabrics.id = colorways.fabric_id
        where results.product_model_id = model.id
        union
        select fabrics.name, true from public.fabrics where fabrics.id = model.main_fabric_id
      ) as used
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('name', by_size.name, 'rows', by_size.rows) order by by_size.sort_order, by_size.name
      ), '[]')
      from (
        select
          sizes.name,
          sizes.sort_order,
          jsonb_agg(
            jsonb_build_object(
              'number', cards.number,
              'maker_name', cards.maker_name,
              'maker_code', cards.maker_code,
              'quantity', cards.quantity,
              'taken_on', cards.taken_on,
              'handed_in_on', cards.handed_in_on,
              'is_inspected', private.is_inspected(cards.id),
              'passed', checked.passed,
              'rejected', checked.rejected,
              'note', cards.incomplete_note
            )
            order by cards.number
          ) as rows
        from private.sewing_card_details as cards
        join public.sizes on sizes.id = cards.size_id
        cross join lateral (
          select sum(items.passed)::integer as passed, sum(items.rejected)::integer as rejected
          from private.inspected_items as items
          where items.sewing_card_id = cards.id
        ) as checked
        where cards.product_model_id = model.id and cards.voided_at is null
        group by sizes.id, sizes.name, sizes.sort_order
      ) as by_size
    )
  from (values (1)) as one
  left join public.cutters on cutters.id = model.cutter_id;
end
$$;

create function public.list_worker_books(
  brand_id uuid,
  first_day date,
  last_day date,
  only_worker_id uuid default null
) returns table (
  worker_id uuid,
  worker_code text,
  worker_name text,
  account_provider text,
  account_number text,
  account_holder text,
  opening_balance bigint,
  weeks jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_worker_books.brand_id, '{sewing,finance}');

  return query
  with entries as (
    select
      slips.worker_id,
      slips.pays_on as week,
      slips.sewing_wage + slips.additions - slips.deductions as wage,
      0::bigint as advance,
      0::bigint as repayment
    from public.wage_payments as slips
    where slips.brand_id = list_worker_books.brand_id and slips.voided_at is null
    union all
    select
      movements.worker_id,
      movements.occurred_on + ((13 - extract(isodow from movements.occurred_on)::integer) % 7),
      0,
      case when movements.kind in ('opening', 'advance') then movements.amount else 0 end,
      case when movements.kind in ('repayment', 'write_off') then movements.amount else 0 end
    from public.cash_advance_movements as movements
    where movements.brand_id = list_worker_books.brand_id and movements.voided_at is null
  ), by_week as (
    select
      entries.worker_id,
      entries.week,
      sum(entries.wage)::bigint as wage,
      sum(entries.advance)::bigint as advance,
      sum(entries.repayment)::bigint as repayment,
      (sum(sum(entries.advance) - sum(entries.repayment))
        over (partition by entries.worker_id order by entries.week))::bigint as balance
    from entries
    where entries.week <= list_worker_books.last_day
      and (list_worker_books.only_worker_id is null or entries.worker_id = list_worker_books.only_worker_id)
    group by entries.worker_id, entries.week
  )
  select
    workers.id, workers.code, workers.name,
    accounts.provider, accounts.account_number, accounts.account_holder,
    coalesce((
      select earlier.balance from by_week as earlier
      where earlier.worker_id = workers.id and earlier.week < list_worker_books.first_day
      order by earlier.week desc
      limit 1
    ), 0),
    book.weeks
  from (
    select
      by_week.worker_id,
      jsonb_agg(
        jsonb_build_object(
          'pays_on', by_week.week, 'wage', by_week.wage, 'advance', by_week.advance,
          'repayment', by_week.repayment, 'balance', by_week.balance
        )
        order by by_week.week
      ) as weeks
    from by_week
    where by_week.week >= list_worker_books.first_day
    group by by_week.worker_id
  ) as book
  join public.workers on workers.id = book.worker_id
  left join public.worker_payment_accounts as accounts
    on accounts.worker_id = workers.id and accounts.replaced_at is null
  order by lower(workers.name), workers.id;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.list_payroll_days(uuid, date),
  public.list_payroll_extras(uuid, date),
  public.get_production_receipt(uuid),
  public.list_worker_books(uuid, date, date, uuid)
to authenticated;
