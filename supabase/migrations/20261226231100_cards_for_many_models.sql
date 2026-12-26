alter table public.sewing_cards add column card_batch_id uuid;
create index sewing_cards_card_batch_id_idx on public.sewing_cards (card_batch_id) where card_batch_id is not null;

insert into private.draft_forms (form_name, roles) values ('many_sewing_cards', '{sewing}');

create function private.make_sewing_cards(
  model public.product_models,
  taken_on date,
  wage_level public.wage_level,
  cards jsonb,
  card_batch_id uuid default null
) returns setof public.sewing_cards
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  entered record;
  new_card public.sewing_cards;
begin
  if make_sewing_cards.model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  if make_sewing_cards.taken_on is null
    or make_sewing_cards.taken_on > (now() at time zone 'Asia/Jakarta')::date
    or make_sewing_cards.taken_on < make_sewing_cards.model.cut_on then
    raise exception 'Sewing starts between the cut and today' using errcode = 'KJ004';
  end if;
  if coalesce(jsonb_array_length(make_sewing_cards.cards), 0) not between 1 and 200 then
    raise exception 'Between 1 and 200 cards can be made at once' using errcode = 'KJ005';
  end if;

  insert into public.product_model_wages (brand_id, product_model_id, level)
  select make_sewing_cards.model.brand_id, make_sewing_cards.model.id, make_sewing_cards.wage_level
  where make_sewing_cards.wage_level is not null
  on conflict do nothing;

  for entered in
    select entry.*
    from jsonb_array_elements(make_sewing_cards.cards) with ordinality as item (value, place)
    cross join jsonb_to_record(item.value) as entry (
      size_id uuid, fabric_colorway_id uuid, quantity integer, worker_id uuid, sewing_workshop_id uuid
    )
    order by item.place
  loop
    perform private.require_sewer(make_sewing_cards.model.brand_id, entered.worker_id, entered.sewing_workshop_id);
    if coalesce(entered.quantity, 0) < 1 or entered.quantity > coalesce((
      select sum(results.remaining) from private.uncarded_results as results
      where results.product_model_id = make_sewing_cards.model.id
        and results.size_id = entered.size_id
        and (entered.fabric_colorway_id is null or results.fabric_colorway_id = entered.fabric_colorway_id)
    ), 0) then
      raise exception 'There are not enough cut pieces left' using errcode = 'KJ006';
    end if;

    insert into public.sewing_cards (
      brand_id, number, product_model_id, size_id, taken_on, worker_id, sewing_workshop_id, wage_rate, card_batch_id
    )
    values (
      make_sewing_cards.model.brand_id,
      private.next_document_number(make_sewing_cards.model.brand_id, 'sewing_card'),
      make_sewing_cards.model.id,
      entered.size_id,
      make_sewing_cards.taken_on,
      entered.worker_id,
      entered.sewing_workshop_id,
      private.require_sewing_wage(make_sewing_cards.model.id, entered.sewing_workshop_id, make_sewing_cards.taken_on),
      make_sewing_cards.card_batch_id
    )
    returning * into new_card;

    insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
    select new_card.brand_id, new_card.id, split.cutting_result_id, split.share
    from private.split_card_colors(
      new_card.product_model_id, entered.size_id, entered.fabric_colorway_id, entered.quantity
    ) as split;

    return next new_card;
  end loop;
end
$$;

create or replace function public.issue_sewing_cards(
  product_model_id uuid,
  taken_on date,
  wage_level public.wage_level,
  cards jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns table (
  id uuid,
  number text
)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models as models
  where models.id = issue_sewing_cards.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{sewing}');

  return query
  select made.id, made.number
  from private.make_sewing_cards(
    model, issue_sewing_cards.taken_on, issue_sewing_cards.wage_level, issue_sewing_cards.cards
  ) as made;

  perform private.finish_draft(issue_sewing_cards.draft_id, issue_sewing_cards.editing_key);
end
$$;

create function public.issue_cards_for_models(
  brand_id uuid,
  taken_on date,
  models jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns uuid
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  new_batch_id uuid := gen_random_uuid();
  most_models constant integer := 50;
  most_cards constant integer := 500;
  entered record;
  model public.product_models;
begin
  perform private.require_brand(issue_cards_for_models.brand_id, '{sewing}');
  if coalesce(jsonb_array_length(issue_cards_for_models.models), 0) not between 1 and most_models or (
    select sum(jsonb_array_length(item.value -> 'cards')) > most_cards
    from jsonb_array_elements(issue_cards_for_models.models) as item
  ) then
    raise exception 'At most % models and % cards can be saved at once', most_models, most_cards using errcode = 'KJ016';
  end if;

  perform from public.product_models as chosen
  where chosen.brand_id = issue_cards_for_models.brand_id
    and chosen.id in (
      select (item.value ->> 'product_model_id')::uuid from jsonb_array_elements(issue_cards_for_models.models) as item
    )
  order by chosen.id
  for update;

  for entered in
    select entry.*
    from jsonb_array_elements(issue_cards_for_models.models) with ordinality as item (value, place)
    cross join jsonb_to_record(item.value) as entry (product_model_id uuid, wage_level public.wage_level, cards jsonb)
    order by item.place
  loop
    select * into model from public.product_models as chosen
    where chosen.id = entered.product_model_id and chosen.brand_id = issue_cards_for_models.brand_id;
    if model.id is null then
      raise exception 'This model is not one of the brand' using errcode = '42501';
    end if;
    begin
      perform private.make_sewing_cards(
        model, issue_cards_for_models.taken_on, entered.wage_level, entered.cards, new_batch_id
      );
    exception when others then
      if sqlstate !~ '^(KJ|CT)' then
        raise;
      end if;
      raise exception '%', sqlerrm using errcode = sqlstate, detail = model.code;
    end;
  end loop;

  perform private.finish_draft(issue_cards_for_models.draft_id, issue_cards_for_models.editing_key);
  return new_batch_id;
end
$$;

create function private.uncarded_models(brand_id uuid) returns table (product_model_id uuid, is_waiting boolean)
language sql stable set search_path = ''
as $$
  select
    models.id,
    not exists (
      select from public.sewing_cards as cards
      where cards.product_model_id = models.id and cards.voided_at is null and cards.is_past
    ) or exists (
      select from public.sewing_cards as cards
      where cards.product_model_id = models.id and cards.voided_at is null and cards.handed_in_on is null
    )
  from public.product_models as models
  where models.brand_id = uncarded_models.brand_id
    and models.voided_at is null
    and models.archived_at is null
    and exists (
      select from private.uncarded_results as results
      where results.product_model_id = models.id and results.remaining > 0
    )
$$;

create function private.count_uncarded_cuts(brand_id uuid) returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer
  from private.uncarded_models(count_uncarded_cuts.brand_id) as models
  where models.is_waiting
    and count_uncarded_cuts.brand_id in (select private.brand_ids_with_role('{sewing}'))
$$;

create function public.list_models_to_card(brand_id uuid) returns table (
  id uuid,
  code text,
  cut_on date,
  wage_level public.wage_level,
  is_waiting boolean,
  sizes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_models_to_card.brand_id, '{sewing}');

  return query
  select models.id, models.code, models.cut_on, wages.level, uncarded.is_waiting, cut.sizes
  from private.uncarded_models(list_models_to_card.brand_id) as uncarded
  join public.product_models as models on models.id = uncarded.product_model_id
  left join public.product_model_wages as wages on wages.product_model_id = models.id
  cross join lateral (
    select jsonb_agg(
      jsonb_build_object('id', left_over.size_id, 'name', left_over.name, 'remaining', left_over.remaining)
      order by left_over.sort_order, left_over.name
    ) as sizes
    from (
      select results.size_id, sizes.name, sizes.sort_order, sum(results.remaining) as remaining
      from private.uncarded_results as results
      join public.sizes on sizes.id = results.size_id
      where results.product_model_id = models.id
      group by results.size_id, sizes.name, sizes.sort_order
      having sum(results.remaining) > 0
    ) as left_over
  ) as cut
  order by models.cut_on desc, models.created_at desc, models.code, models.id
  limit 500;
end
$$;

drop function public.list_sewing_cards_to_print(uuid, uuid, boolean);
create function public.list_sewing_cards_to_print(
  only_product_model_id uuid default null,
  only_sewing_card_id uuid default null,
  only_unprinted boolean default false,
  only_card_batch_id uuid default null
) returns table (
  id uuid,
  number text,
  model_code text,
  period_label text,
  cutter_name text,
  size_name text,
  quantity integer,
  colors jsonb,
  wage_level public.wage_level,
  taken_on date,
  maker_code text,
  maker_name text,
  print_count integer
)
language sql stable security definer set search_path = ''
as $$
  select
    cards.id,
    cards.number,
    cards.model_code,
    right(periods.name, 2),
    cutters.name,
    cards.size_name,
    cards.quantity,
    private.sewing_card_colors(cards.id),
    wages.level,
    cards.taken_on,
    cards.maker_code,
    cards.maker_name,
    cards.print_count
  from private.sewing_card_details as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
  join public.cutters on cutters.id = models.cutter_id
  left join public.product_model_wages as wages on wages.product_model_id = cards.product_model_id
  where (
      cards.id = list_sewing_cards_to_print.only_sewing_card_id
      or cards.product_model_id = list_sewing_cards_to_print.only_product_model_id and cards.handed_in_on is null
      or cards.id in (
        select made.id from public.sewing_cards as made
        where made.card_batch_id = list_sewing_cards_to_print.only_card_batch_id
      )
    )
    and (not list_sewing_cards_to_print.only_unprinted or cards.print_count = 0)
    and cards.voided_at is null
    and cards.brand_id in (select private.brand_ids_with_role('{sewing,finance}'))
  order by length(cards.number), cards.number
  limit case when list_sewing_cards_to_print.only_card_batch_id is null then 200 else 500 end
$$;

do $$
begin
  execute regexp_replace(
    pg_get_functiondef('public.my_waiting_work(uuid)'::regprocedure),
    '\s*\$function\$\s*$',
    $waiting$
  union all
  select 'uncarded_cut'::public.waiting_kind, cuts.amount
  from private.count_uncarded_cuts(my_waiting_work.brand_id) as cuts (amount)
  where cuts.amount > 0
$function$
$waiting$
  );
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  public.issue_cards_for_models(uuid, date, jsonb, uuid, uuid),
  public.list_models_to_card(uuid),
  public.list_sewing_cards_to_print(uuid, uuid, boolean, uuid)
from public, anon;
grant execute on function private.count_uncarded_cuts(uuid) to authenticated;
grant execute on function
  public.issue_cards_for_models(uuid, date, jsonb, uuid, uuid),
  public.list_models_to_card(uuid),
  public.list_sewing_cards_to_print(uuid, uuid, boolean, uuid)
to authenticated;
