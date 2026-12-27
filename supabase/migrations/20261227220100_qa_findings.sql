create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := case
    when strpos(patch_function.target, '(') > 0 then patch_function.target::regprocedure
    else patch_function.target::regproc::oid::regprocedure
  end;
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

create function private.is_card_unchecked(sewing_card_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from private.inspected_items as items
    where items.sewing_card_id = is_card_unchecked.sewing_card_id and items.remaining > 0
  )
$$;

create function private.count_uninspected_cards(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(distinct cards.id)::integer
  from private.inspected_items as items
  join public.sewing_cards as cards on cards.id = items.sewing_card_id
  where items.brand_id = count_uninspected_cards.brand_id
    and items.brand_id in (select private.brand_ids_with_role('{sewing}'))
    and items.remaining > 0
    and cards.handed_in_on is not null
    and cards.voided_at is null
    and not cards.is_past
$$;

select private.patch_function('public.my_waiting_work', array[[
  $old$where warnings.kind in ('low_goods', 'low_supplies', 'late_sewing')$old$,
  $new$where warnings.kind in ('low_goods', 'low_supplies', 'late_sewing')
  union all
  select 'uninspected_cards'::public.waiting_kind, cards.amount
  from private.count_uninspected_cards(my_waiting_work.brand_id) as cards (amount)
  where cards.amount > 0$new$
]]);

select private.patch_function('public.list_sewing_cards', array[
  ['handed_in_on date, days_out integer)', 'handed_in_on date, days_out integer, is_inspected boolean)'],
  [
    $old$sorted.taken_on end
  from sorted$old$,
    $new$sorted.taken_on end,
    sorted.handed_in_on is not null and not private.is_card_unchecked(sorted.id)
  from sorted$new$
  ]
], is_replaced => true);

select private.patch_function('private.split_fabric_usages', array[
  ['least(
        stock.available,', 'least(
        coalesce(stock.available, 0),']
]);

revoke execute on function private.is_card_unchecked(uuid) from public, anon;
revoke execute on function private.count_uninspected_cards(uuid) from public, anon;
grant execute on function private.count_uninspected_cards(uuid) to authenticated;
revoke execute on function public.list_sewing_cards(
  uuid, text, uuid, uuid[], uuid[], uuid[], public.sewing_card_status[], date, date, date, date,
  public.sewing_card_sort, uuid, integer, boolean
) from public, anon;
grant execute on function public.list_sewing_cards(
  uuid, text, uuid, uuid[], uuid[], uuid[], public.sewing_card_status[], date, date, date, date,
  public.sewing_card_sort, uuid, integer, boolean
) to authenticated;

select private.patch_function('private.profit_report', array[[
  '<> all (private.hidden_money_sources(profit_report.brand_id))',
  '<> all ((select private.hidden_money_sources(profit_report.brand_id))::public.money_source[])'
]]);
select private.patch_function('private.cash_report', array[[
  '<> all (private.hidden_money_sources(cash_report.brand_id))',
  '<> all ((select private.hidden_money_sources(cash_report.brand_id))::public.money_source[])'
]]);
select private.patch_function('public.get_cash_by_category', array[[
  '<> all (private.hidden_money_sources(get_cash_by_category.brand_id))',
  '<> all ((select private.hidden_money_sources(get_cash_by_category.brand_id))::public.money_source[])'
]]);

do $$
declare
  definition text := pg_get_viewdef('private.sewing_card_details'::regclass, true);
  old_code text := 'private.shown_code(models.id) AS model_code';
  old_join text := 'JOIN sizes ON';
begin
  if strpos(definition, old_code) = 0 or strpos(definition, old_join) = 0 then
    raise exception 'The view private.sewing_card_details changed';
  end if;
  definition := replace(definition, old_code, 'coded.model_code');
  definition := replace(
    definition, old_join,
    'join lateral (select private.shown_code(models.id) as model_code offset 0) as coded on true JOIN sizes ON'
  );
  execute 'create or replace view private.sewing_card_details with (security_invoker = true) as ' || definition;
end
$$;

drop function private.patch_function(text, text[], boolean);
