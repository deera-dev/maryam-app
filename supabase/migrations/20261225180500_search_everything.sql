create type public.search_kind as enum (
  'product',
  'model_to_sew',
  'sewing_card',
  'worker',
  'cash_advance',
  'wage_payment',
  'fabric',
  'fabric_purchase',
  'supply',
  'supply_purchase',
  'supplier',
  'delivery_note',
  'stock_count',
  'stock_opening',
  'staff',
  'sewing_workshop',
  'cutter',
  'location',
  'size',
  'cash_account',
  'reject_reason',
  'fabric_type',
  'color',
  'supply_type'
);
create type public.search_state as enum ('in_use', 'archived', 'voided', 'closed');

create view private.searchable_records as
  select
    models.brand_id,
    'product'::public.search_kind as kind,
    models.id,
    null::text as code,
    models.code as title,
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = models.main_fabric_id) as detail,
    (
      select string_agg(distinct items.plain_color_name, ' ') from private.product_item_names as items
      where items.product_model_id = models.id
    ) as extra,
    models.cut_on as happened_on,
    (case
      when models.voided_at is not null then 'voided'
      when models.archived_at is not null then 'archived'
      else 'in_use'
    end)::public.search_state as state
  from public.product_models as models
  union all
  select
    models.brand_id, 'model_to_sew', models.id, null, models.code, null, null, models.cut_on, 'in_use'
  from public.product_models as models
  where models.voided_at is null
    and models.archived_at is null
    and exists (select from public.cutting_results as results where results.product_model_id = models.id)
  union all
  select
    cards.brand_id, 'sewing_card', cards.id, cards.number, concat_ws(' · ', models.code, sizes.name),
    coalesce(workers.name, workshops.name), coalesce(workers.code, workshops.code), cards.taken_on,
    (case when cards.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.sewing_cards as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.sizes on sizes.id = cards.size_id
  left join public.workers on workers.id = cards.worker_id
  left join public.sewing_workshops as workshops on workshops.id = cards.sewing_workshop_id
  union all
  select
    workers.brand_id, 'worker', workers.id, workers.code, workers.name, null, null, null,
    (case when workers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.workers
  union all
  select
    workers.brand_id, 'cash_advance', workers.id, workers.code, workers.name, null, null, null,
    (case when workers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.workers
  where exists (select from public.cash_advance_movements as movements where movements.worker_id = workers.id)
  union all
  select
    slips.brand_id, 'wage_payment', slips.id, slips.document_number, workers.name, null, workers.code, slips.pays_on,
    (case when slips.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.wage_payments as slips
  join public.workers on workers.id = slips.worker_id
  union all
  select
    fabrics.brand_id, 'fabric', fabrics.id, fabrics.short_code, concat_ws(' ', fabrics.vendor_code, fabrics.name),
    suppliers.name,
    (
      select string_agg(concat_ws(' ', fabrics.vendor_code || ' / ' || colorways.code, colors.name), ' ')
      from public.fabric_colorways as colorways
      join public.colors on colors.id = colorways.color_id
      where colorways.fabric_id = fabrics.id
    ),
    null,
    (case when fabrics.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.fabrics
  join public.suppliers on suppliers.id = fabrics.supplier_id
  union all
  select
    purchases.brand_id, 'fabric_purchase', purchases.id, purchases.document_number, suppliers.name, bought.names, bought.codes,
    purchases.purchased_on,
    (case when purchases.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  cross join lateral (
    select
      string_agg(distinct concat_ws(' ', fabrics.vendor_code, fabrics.name), ', ') as names,
      string_agg(lots.code, ' ') as codes
    from public.fabric_lots as lots
    join public.fabrics on fabrics.id = lots.fabric_id
    where lots.purchase_id = purchases.id
  ) as bought
  where purchases.kind = 'fabric'
  union all
  select
    supplies.brand_id, 'supply', supplies.id, supplies.code, supplies.name, supply_types.name, null, null,
    (case when supplies.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.supplies
  join public.supply_types on supply_types.id = supplies.supply_type_id
  union all
  select
    purchases.brand_id, 'supply_purchase', purchases.id, purchases.document_number, suppliers.name,
    (
      select string_agg(distinct supplies.name, ', ') from public.supply_lots as lots
      join public.supplies on supplies.id = lots.supply_id
      where lots.purchase_id = purchases.id
    ),
    null, purchases.purchased_on,
    (case when purchases.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.purchases
  join public.suppliers on suppliers.id = purchases.supplier_id
  where purchases.kind = 'supply'
  union all
  select
    suppliers.brand_id, 'supplier', suppliers.id, null, suppliers.name, null, null, null,
    (case when suppliers.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.suppliers
  union all
  select
    notes.brand_id, 'delivery_note', notes.id, notes.document_number, destinations.name, origins.name,
    (
      select string_agg(distinct models.code, ' ') from public.delivery_note_items as lines
      join public.product_items as items on items.id = lines.product_item_id
      join public.product_models as models on models.id = items.product_model_id
      where lines.delivery_note_id = notes.id
    ),
    (notes.created_at at time zone 'Asia/Jakarta')::date,
    (case when notes.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.delivery_notes as notes
  join public.locations as origins on origins.id = notes.from_location_id
  join public.locations as destinations on destinations.id = notes.to_location_id
  union all
  select
    counts.brand_id, 'stock_count', counts.id, counts.document_number, locations.name, null, null,
    (counts.created_at at time zone 'Asia/Jakarta')::date,
    (case when counts.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.stock_counts as counts
  join public.locations on locations.id = counts.location_id
  union all
  select
    openings.brand_id, 'stock_opening', openings.id, null, models.code, locations.name, null,
    (openings.created_at at time zone 'Asia/Jakarta')::date,
    (case when openings.voided_at is null then 'in_use' else 'voided' end)::public.search_state
  from public.stock_openings as openings
  join public.product_models as models on models.id = openings.product_model_id
  join public.locations on locations.id = openings.location_id
  union all
  select
    brands.id, 'staff', staff.id, staff.username, coalesce(staff.full_name, staff.username), null, null, null,
    (case when staff.status = 'closed' then 'closed' else 'in_use' end)::public.search_state
  from public.staff
  join public.brands on brands.company_id = staff.company_id
  where staff.id in (select private.visible_staff_ids())
  union all
  select
    workshops.brand_id, 'sewing_workshop', workshops.id, workshops.code, workshops.name, null, null, null,
    (case when workshops.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.sewing_workshops as workshops
  union all
  select
    cutters.brand_id, 'cutter', cutters.id, cutters.initials, cutters.name, null, null, null,
    (case when cutters.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.cutters
  union all
  select
    locations.brand_id, 'location', locations.id, null, locations.name, locations.address, null, null,
    (case when locations.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.locations
  union all
  select
    sizes.brand_id, 'size', sizes.id, null, sizes.name, null, null, null,
    (case when sizes.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.sizes
  union all
  select
    accounts.brand_id, 'cash_account', accounts.id, null, accounts.name, null, null, null,
    (case when accounts.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.cash_accounts as accounts
  union all
  select
    reasons.brand_id, 'reject_reason', reasons.id, null, reasons.name, null, null, null,
    (case when reasons.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.reject_reasons as reasons
  union all
  select
    types.brand_id, 'fabric_type', types.id, null, types.name, null, null, null,
    (case when types.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.fabric_types as types
  union all
  select
    colors.brand_id, 'color', colors.id, null, colors.name, null, null, null,
    (case when colors.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.colors
  union all
  select
    types.brand_id, 'supply_type', types.id, null, types.name, null, null, null,
    (case when types.archived_at is null then 'in_use' else 'archived' end)::public.search_state
  from public.supply_types as types;

create function private.searchable_kinds(brand_id uuid) returns public.search_kind[]
language sql stable security definer set search_path = ''
as $$
  select array(
    select opened.kind
    from (values
      ('{cutting,fabric_warehouse,distribution,cashier,finishing,finance}'::public.staff_role[], '{product}'::public.search_kind[]),
      ('{sewing,finance}', '{model_to_sew,sewing_card,worker,cash_advance,wage_payment}'),
      ('{fabric_warehouse,cutting,finance}', '{fabric,fabric_purchase}'),
      ('{finance}', '{supply,supply_purchase}'),
      ('{fabric_warehouse,finance}', '{supplier}'),
      ('{distribution,cashier,finishing,finance}', '{delivery_note,stock_count,stock_opening}'),
      ('{fabric_warehouse}', '{color}'),
      (
        '{}',
        '{staff,sewing_workshop,cutter,location,size,cash_account,reject_reason,fabric_type,supply_type}'
      )
    ) as access (roles, kinds)
    cross join unnest(access.kinds) as opened (kind)
    where searchable_kinds.brand_id in (select private.brand_ids_with_role(access.roles))
  )
$$;

create function private.squeeze(words text) returns text
language sql immutable set search_path = ''
as $$ select regexp_replace(lower(squeeze.words), '[^[:alnum:]]', '', 'g') $$;

create function private.match_records(
  brand_id uuid, kinds public.search_kind[], search text, kind_words jsonb, allow_typos boolean
) returns table (
  kind public.search_kind,
  id uuid,
  code text,
  title text,
  detail text,
  happened_on date,
  state public.search_state,
  distance real
)
language sql stable set search_path = ''
as $$
  with typed as materialized (
    select
      words.word,
      ' ' || words.word as word_start,
      private.squeeze(words.word) as squeezed,
      match_records.allow_typos and length(words.word) >= 4 and words.word !~ '[0-9]' as may_be_typo
    from (
      select distinct word from regexp_split_to_table(lower(left(match_records.search, 100)), '\s+') as split (word)
    ) as words
    where private.squeeze(words.word) <> ''
  ), whole as materialized (
    select private.squeeze(match_records.search) as squeezed
  ), described as materialized (
    select
      records.*,
      lower(concat_ws(' ', '', records.title, records.code)) as names,
      lower(concat_ws(' ', '', records.title, records.code, records.detail, records.extra)) as own_words,
      ' ' || lower(coalesce(match_records.kind_words ->> records.kind::text, '')) as shared_words
    from private.searchable_records as records
    where records.brand_id = match_records.brand_id and records.kind = any (match_records.kinds)
  ), squeezed as materialized (
    select described.*, translate(described.names, ' -/.·', '') as squeezed from described
  )
  select
    squeezed.kind, squeezed.id, squeezed.code, squeezed.title, squeezed.detail, squeezed.happened_on, squeezed.state,
    (found.distance + case
      when whole.squeezed in (private.squeeze(squeezed.title), private.squeeze(squeezed.code)) then 0 else 1
    end)::real
  from squeezed
  cross join whole
  cross join lateral (
    select sum(coalesce(compared.own, 0)) as distance
    from typed
    cross join lateral (
      select case
        when strpos(squeezed.names, typed.word_start) = 1 then 0
        when strpos(squeezed.names, typed.word_start) > 0 or strpos(squeezed.squeezed, typed.squeezed) = 1 then 1
        when strpos(squeezed.own_words, typed.word_start) > 0 then 2
        when strpos(squeezed.own_words, typed.word) > 0 or strpos(squeezed.squeezed, typed.squeezed) > 0 then 3
        when typed.may_be_typo and extensions.word_similarity(typed.word, squeezed.own_words) >= 0.5
        then 5 - extensions.word_similarity(typed.word, squeezed.own_words)
      end as own
    ) as compared
    having count(compared.own) > 0
      and bool_and(compared.own is not null or strpos(squeezed.shared_words, typed.word_start) > 0)
  ) as found
$$;

create function public.search_everything(
  brand_id uuid,
  search text,
  kind_words jsonb default '{}',
  only_kind public.search_kind default null,
  page_size integer default 5
) returns table (
  kind public.search_kind,
  id uuid,
  code text,
  title text,
  detail text,
  happened_on date,
  state public.search_state,
  distance real,
  total integer,
  is_guess boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  kinds public.search_kind[] := private.searchable_kinds(search_everything.brand_id);
begin
  if only_kind is not null then
    kinds := array(select opened.kind from unnest(kinds) as opened (kind) where opened.kind = only_kind);
  end if;

  foreach is_guess in array '{false,true}'::boolean[] loop
    return query
    with ranked as (
      select
        found.*,
        row_number() over (
          partition by found.kind
          order by found.state <> 'in_use', found.distance, found.happened_on desc nulls last, found.title, found.id
        ) as place,
        count(*) over (partition by found.kind)::integer as total
      from private.match_records(
        search_everything.brand_id, kinds, search_everything.search, search_everything.kind_words, is_guess
      ) as found
    )
    select
      ranked.kind,
      ranked.id,
      ranked.code,
      case when ranked.kind in ('product', 'model_to_sew')
        then concat_ws(' · ', ranked.title, private.period_label(ranked.id))
        else ranked.title
      end,
      ranked.detail,
      ranked.happened_on,
      ranked.state,
      ranked.distance,
      ranked.total,
      is_guess
    from ranked
    where ranked.place <= least(greatest(page_size, 1), 100)
    order by ranked.kind, ranked.place;
    exit when found or search_everything.search !~ '[[:alpha:]]{4}';
  end loop;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function public.search_everything(uuid, text, jsonb, public.search_kind, integer) to authenticated;
