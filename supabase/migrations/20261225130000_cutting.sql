alter table public.sizes add constraint sizes_id_brand_id_key unique (id, brand_id);

create table public.fiscal_periods (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (name ~ '^[0-9]{4}$'),
  starts_on date not null,
  ends_on date check (ends_on >= starts_on),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (id, brand_id),
  unique (brand_id, name)
);

create unique index fiscal_periods_current_key on public.fiscal_periods (brand_id) where ends_on is null;
create index fiscal_periods_created_by_idx on public.fiscal_periods (created_by);

create table public.product_models (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  fiscal_period_id uuid not null,
  cutter_id uuid not null,
  sequence_number integer not null check (sequence_number > 0),
  main_fabric_id uuid not null,
  short_code text not null check (short_code ~ '^[A-Z]{3}$'),
  code text not null,
  cut_on date not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (fiscal_period_id, brand_id) references public.fiscal_periods (id, brand_id),
  foreign key (cutter_id, brand_id) references public.cutters (id, brand_id),
  foreign key (main_fabric_id, brand_id) references public.fabrics (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index product_models_code_key on public.product_models (brand_id, fiscal_period_id, code)
where voided_at is null;
create unique index product_models_sequence_number_key
on public.product_models (cutter_id, fiscal_period_id, sequence_number)
where voided_at is null;
create index product_models_brand_id_cut_on_idx on public.product_models (brand_id, cut_on desc);
create index product_models_fiscal_period_id_idx on public.product_models (fiscal_period_id, brand_id);
create index product_models_cutter_id_idx on public.product_models (cutter_id, brand_id);
create index product_models_main_fabric_id_idx on public.product_models (main_fabric_id, brand_id);
create index product_models_created_by_idx on public.product_models (created_by);
create index product_models_voided_by_idx on public.product_models (voided_by);

create table public.cutting_results (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  fabric_colorway_id uuid not null references public.fabric_colorways (id),
  size_id uuid not null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (product_model_id, fabric_colorway_id, size_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (size_id, brand_id) references public.sizes (id, brand_id)
);

create index cutting_results_brand_id_idx on public.cutting_results (brand_id);
create index cutting_results_product_model_id_idx on public.cutting_results (product_model_id, brand_id);
create index cutting_results_fabric_colorway_id_idx on public.cutting_results (fabric_colorway_id);
create index cutting_results_size_id_idx on public.cutting_results (size_id, brand_id);
create index cutting_results_created_by_idx on public.cutting_results (created_by);

create table public.fabric_usages (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  fabric_lot_id uuid not null,
  quantity numeric(12, 2) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (product_model_id, fabric_lot_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (fabric_lot_id, brand_id) references public.fabric_lots (id, brand_id)
);

create index fabric_usages_brand_id_idx on public.fabric_usages (brand_id);
create index fabric_usages_product_model_id_idx on public.fabric_usages (product_model_id, brand_id);
create index fabric_usages_fabric_lot_id_idx on public.fabric_usages (fabric_lot_id, brand_id);
create index fabric_usages_created_by_idx on public.fabric_usages (created_by);

alter table public.fiscal_periods enable row level security;
alter table public.product_models enable row level security;
alter table public.cutting_results enable row level security;
alter table public.fabric_usages enable row level security;

grant select on
  public.fiscal_periods,
  public.product_models,
  public.cutting_results,
  public.fabric_usages
to authenticated;
grant update (archived_at) on public.product_models to authenticated;

create policy "staff read fiscal periods of their brands" on public.fiscal_periods for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "staff read product models of their brands" on public.product_models for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers archive product models of their brands" on public.product_models for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create policy "staff read cutting results of their brands" on public.cutting_results for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "fabric staff read fabric usages of their brands" on public.fabric_usages for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{fabric_warehouse,cutting,finance}')));

create trigger write_audit_log after insert or update or delete on public.fiscal_periods
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.product_models
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.cutting_results
for each row execute function private.write_audit_log('product_model_id');
create trigger write_audit_log after insert or update or delete on public.fabric_usages
for each row execute function private.write_audit_log('product_model_id');

insert into private.draft_forms (form_name, roles) values ('cutting', '{cutting,fabric_warehouse}');

create or replace view private.record_names as
  select id, coalesce(full_name, username) as name from public.staff
  union all
  select id, name from public.brands
  union all
  select id, name from public.locations
  union all
  select id, name from public.sizes
  union all
  select id, name from public.suppliers
  union all
  select id, name from public.cash_accounts
  union all
  select id, name from public.fabric_types
  union all
  select id, name from public.colors
  union all
  select id, name from public.supply_types
  union all
  select id, concat_ws(' ', vendor_code, name) from public.fabrics
  union all
  select colorways.id, concat_ws(' ', colorways.code, colors.name)
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  union all
  select id, name from public.supplies
  union all
  select id, name from public.cutters
  union all
  select id, name from public.fiscal_periods
  union all
  select id, code from public.product_models
  union all
  select id, code from public.fabric_lots;

create or replace view private.fabric_stock with (security_invoker = true) as
  select
    lots.id as lot_id,
    lots.brand_id,
    lots.fabric_id,
    lots.fabric_colorway_id,
    lots.quantity,
    case when purchases.voided_at is null then
      lots.quantity - coalesce((
        select sum(usages.quantity)
        from public.fabric_usages as usages
        join public.product_models as models on models.id = usages.product_model_id
        where usages.fabric_lot_id = lots.id and models.voided_at is null
      ), 0)
    else 0 end as remaining,
    purchases.purchased_on,
    purchases.voided_at
  from public.fabric_lots as lots
  join public.purchases on purchases.id = lots.purchase_id;

create function private.keep_used_initials() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from public.product_models as models where models.cutter_id = new.id) then
    raise exception 'These initials are already part of a model code' using errcode = 'CT001';
  end if;
  return new;
end
$$;

create trigger keep_used_initials before update of initials on public.cutters
for each row when (old.initials <> new.initials) execute function private.keep_used_initials();

create function private.current_fiscal_period(brand_id uuid) returns uuid
language plpgsql set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  period_id uuid;
begin
  insert into public.fiscal_periods as periods (brand_id, name, starts_on)
  values (current_fiscal_period.brand_id, to_char(today, 'YYYY'), today)
  on conflict do nothing;

  select periods.id into period_id from public.fiscal_periods as periods
  where periods.brand_id = current_fiscal_period.brand_id and periods.ends_on is null;
  return period_id;
end
$$;

create function private.next_model_number(cutter_id uuid) returns integer
language sql stable set search_path = ''
as $$
  with numbered as (
    select models.sequence_number, bool_or(models.voided_at is null) as is_kept
    from public.product_models as models
    join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
    where models.cutter_id = next_model_number.cutter_id and periods.ends_on is null
    group by models.sequence_number
  )
  select coalesce(
    min(numbered.sequence_number) filter (where not numbered.is_kept),
    max(numbered.sequence_number) + 1,
    1
  )
  from numbered
$$;

create function private.model_code(initials text, sequence_number integer, short_code text) returns text
language sql immutable set search_path = ''
as $$
  select concat_ws(
    '-',
    initials,
    lpad(sequence_number::text, greatest(3, length(sequence_number::text)), '0'),
    short_code
  )
$$;

create function private.split_fabric_usages(brand_id uuid, usages jsonb) returns table (
  place bigint,
  fabric_id uuid,
  colorway_id uuid,
  wanted numeric,
  lot_id uuid,
  lot_code text,
  purchased_on date,
  remaining numeric,
  quantity numeric
)
language sql stable set search_path = ''
as $$
  with entered as (
    select
      entry.place,
      (entry.value ->> 'colorway_id')::uuid as colorway_id,
      (entry.value ->> 'unit')::public.quantity_unit as unit,
      (entry.value ->> 'quantity')::numeric as quantity,
      case when jsonb_typeof(entry.value -> 'lots') = 'array' then entry.value -> 'lots' end as chosen_lots
    from jsonb_array_elements(usages) with ordinality as entry (value, place)
  ), chosen as (
    select
      entered.place,
      (lot.value ->> 'lot_id')::uuid as lot_id,
      private.to_fabric_quantity((lot.value ->> 'quantity')::numeric, entered.unit) as quantity
    from entered
    cross join jsonb_array_elements(entered.chosen_lots) as lot (value)
  ), needed as (
    select
      entered.place,
      colorways.id as colorway_id,
      colorways.fabric_id,
      entered.chosen_lots is not null as is_chosen,
      coalesce(
        case when entered.chosen_lots is null
          then private.to_fabric_quantity(entered.quantity, entered.unit)
          else (select sum(chosen.quantity) from chosen where chosen.place = entered.place)
        end,
        0
      ) as wanted
    from entered
    join public.fabric_colorways as colorways on colorways.id = entered.colorway_id
    where colorways.brand_id = split_fabric_usages.brand_id
  )
  select
    needed.place,
    needed.fabric_id,
    needed.colorway_id,
    needed.wanted,
    lots.id,
    lots.code,
    stock.purchased_on,
    stock.remaining,
    case when needed.is_chosen
      then coalesce(chosen.quantity, 0)
      else greatest(0, least(
        stock.remaining,
        needed.wanted - coalesce(sum(stock.remaining) over (
          partition by needed.place
          order by stock.purchased_on, lots.created_at, lots.code
          rows between unbounded preceding and 1 preceding
        ), 0)
      ))
    end
  from needed
  left join (
    public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id and stock.remaining > 0
  ) on lots.fabric_colorway_id = needed.colorway_id
  left join chosen on chosen.place = needed.place and chosen.lot_id = lots.id
  order by needed.place, stock.purchased_on, lots.created_at, lots.code
$$;

create function public.preview_cutting(
  brand_id uuid,
  usages jsonb,
  cutter_id uuid default null,
  main_fabric_id uuid default null,
  short_code text default null
) returns table (
  fabric_id uuid,
  fabric_short_code text,
  code text,
  colorways jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(preview_cutting.brand_id, '{cutting,fabric_warehouse}');

  return query
  with split as (
    select * from private.split_fabric_usages(preview_cutting.brand_id, preview_cutting.usages)
  ), needed as (
    select
      split.place,
      split.fabric_id,
      split.colorway_id,
      split.wanted,
      split.wanted - coalesce(sum(least(split.quantity, split.remaining)), 0) as missing,
      coalesce(jsonb_agg(
        jsonb_build_object(
          'lot_id', split.lot_id,
          'code', split.lot_code,
          'purchased_on', split.purchased_on,
          'remaining', split.remaining,
          'quantity', split.quantity
        )
        order by split.purchased_on, split.lot_code
      ) filter (where split.lot_id is not null), '[]') as lots
    from split
    group by split.place, split.fabric_id, split.colorway_id, split.wanted
  ), main as (
    select fabrics.id, fabrics.short_code
    from needed
    join public.fabrics on fabrics.id = needed.fabric_id
    group by fabrics.id
    order by
      fabrics.id = preview_cutting.main_fabric_id desc nulls last,
      fabrics.unit = 'yard' desc,
      sum(needed.wanted) desc,
      min(needed.place)
    limit 1
  ), named as (
    select main.id, coalesce(upper(private.clean_text(preview_cutting.short_code)), main.short_code) as short_code
    from main
  )
  select
    named.id,
    named.short_code,
    (
      select private.model_code(cutters.initials, private.next_model_number(cutters.id), named.short_code)
      from public.cutters
      where cutters.id = preview_cutting.cutter_id and cutters.brand_id = preview_cutting.brand_id
    ),
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'colorway_id', needed.colorway_id,
          'wanted', needed.wanted,
          'missing', needed.missing,
          'lots', needed.lots
        )
        order by needed.place
      )
      from needed
    ), '[]')
  from (values (1)) as one
  left join named on true;
end
$$;

create function private.check_cutting(brand_id uuid, cut_on date, usages jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  if check_cutting.cut_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A cut cannot be in the future' using errcode = 'CT002';
  end if;

  if jsonb_array_length(check_cutting.usages) = 0 then
    raise exception 'A cut needs fabric' using errcode = 'CT003';
  end if;
  if exists (
    select from jsonb_to_recordset(check_cutting.usages) as entered (colorway_id uuid, unit public.quantity_unit)
    left join public.fabric_colorways as colorways
      on colorways.id = entered.colorway_id and colorways.brand_id = check_cutting.brand_id
    where colorways.id is null
  ) then
    raise exception 'This fabric belongs to another brand' using errcode = '42501';
  end if;
  if exists (
    select from jsonb_to_recordset(check_cutting.usages) as entered (colorway_id uuid, unit public.quantity_unit)
    join public.fabric_colorways as colorways on colorways.id = entered.colorway_id
    join public.fabrics on fabrics.id = colorways.fabric_id
    where (fabrics.unit = 'panel') <> (entered.unit = 'panel')
  ) then
    raise exception 'This fabric is counted in another unit' using errcode = 'FB003';
  end if;

  if exists (
    select from private.split_fabric_usages(check_cutting.brand_id, check_cutting.usages) as split
    group by split.place, split.wanted
    having split.wanted <= 0
      or coalesce(sum(split.quantity), 0) <> split.wanted
      or bool_or(split.quantity > split.remaining)
  ) then
    raise exception 'There is not enough of this fabric left' using errcode = 'CT003';
  end if;
end
$$;

create function private.lock_fabric_lots(usages jsonb) returns void
language plpgsql set search_path = ''
as $$
begin
  perform from public.purchases
  where purchases.id in (
    select lots.purchase_id
    from public.fabric_lots as lots
    join jsonb_to_recordset(lock_fabric_lots.usages) as entered (colorway_id uuid)
      on entered.colorway_id = lots.fabric_colorway_id
  )
  order by purchases.id
  for share;

  perform from public.fabric_lots as lots
  where lots.fabric_colorway_id in (
    select entered.colorway_id from jsonb_to_recordset(lock_fabric_lots.usages) as entered (colorway_id uuid)
  )
  order by lots.id
  for no key update;
end
$$;

create function public.record_cutting(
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
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  cutter public.cutters;
  model public.product_models;
begin
  perform private.require_brand(record_cutting.brand_id, '{cutting,fabric_warehouse}');

  select * into cutter from public.cutters
  where cutters.id = record_cutting.cutter_id and cutters.brand_id = record_cutting.brand_id
  for no key update;
  if cutter.id is null then
    raise exception 'This cutter belongs to another brand' using errcode = '42501';
  end if;

  perform private.lock_fabric_lots(record_cutting.usages);
  perform private.check_cutting(record_cutting.brand_id, record_cutting.cut_on, record_cutting.usages);

  model.fiscal_period_id := private.current_fiscal_period(record_cutting.brand_id);
  model.sequence_number := private.next_model_number(cutter.id);
  model.short_code := upper(trim(record_cutting.short_code));

  insert into public.product_models (
    id, brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on, note
  ) values (
    record_cutting.product_model_id,
    record_cutting.brand_id,
    model.fiscal_period_id,
    cutter.id,
    model.sequence_number,
    record_cutting.main_fabric_id,
    model.short_code,
    private.model_code(cutter.initials, model.sequence_number, model.short_code),
    record_cutting.cut_on,
    private.clean_text(record_cutting.note)
  )
  returning product_models.code into model.code;

  insert into public.fabric_usages (brand_id, product_model_id, fabric_lot_id, quantity)
  select record_cutting.brand_id, record_cutting.product_model_id, split.lot_id, split.quantity
  from private.split_fabric_usages(record_cutting.brand_id, record_cutting.usages) as split
  where split.quantity > 0;

  insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
  select
    record_cutting.brand_id, record_cutting.product_model_id, cut.colorway_id, cut.size_id, cut.quantity
  from jsonb_to_recordset(record_cutting.results) as cut (colorway_id uuid, size_id uuid, quantity integer);

  if exists (
    select from (
      select lots.fabric_colorway_id
      from public.fabric_usages as usages
      join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
      where usages.product_model_id = record_cutting.product_model_id
        and lots.fabric_id = record_cutting.main_fabric_id
    ) as used
    full join (
      select cut.fabric_colorway_id from public.cutting_results as cut
      where cut.product_model_id = record_cutting.product_model_id
    ) as cut using (fabric_colorway_id)
    where used.fabric_colorway_id is null or cut.fabric_colorway_id is null
  ) then
    raise exception 'Every color of the main fabric needs its pieces' using errcode = 'CT004';
  end if;

  perform private.finish_draft(record_cutting.draft_id, record_cutting.editing_key);
  return model.code;
end
$$;

create function private.require_void(brand_id uuid, created_by uuid, created_at timestamptz, reason text) returns text
language plpgsql set search_path = ''
as $$
declare
  given_reason text := left(private.clean_text(require_void.reason), 500);
begin
  if private.own_void_until(require_void.created_by, require_void.created_at) is null then
    perform private.require_permission(require_void.brand_id, 'void_transaction');
  end if;
  if given_reason is null then
    raise exception 'Voiding needs a reason' using errcode = 'PC003';
  end if;
  perform set_config('app.reason', given_reason, true);
  return given_reason;
end
$$;

create function public.void_cutting(product_model_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
  given_reason text;
begin
  select * into model from public.product_models
  where product_models.id = void_cutting.product_model_id
  for update;

  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse,finance}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;

  given_reason := private.require_void(model.brand_id, model.created_by, model.created_at, void_cutting.reason);

  update public.product_models as current_model set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_model.id = model.id;
end
$$;

create or replace function public.void_purchase(purchase_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  purchase public.purchases;
  given_reason text;
begin
  select * into purchase from public.purchases
  where purchases.id = void_purchase.purchase_id
  for update;

  perform private.require_purchase_reader(purchase);
  if purchase.voided_at is not null then
    raise exception 'This purchase was already voided' using errcode = 'PC002';
  end if;
  given_reason := private.require_void(
    purchase.brand_id, purchase.created_by, purchase.created_at, void_purchase.reason
  );
  if exists (
    select from public.fabric_lots as lots
    join private.fabric_stock as stock on stock.lot_id = lots.id
    where lots.purchase_id = purchase.id and stock.remaining < stock.quantity
  ) then
    raise exception 'A part of this purchase was already used' using errcode = 'PC004';
  end if;

  update public.purchases as current_purchase set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_purchase.id = purchase.id;

  update public.payables as current_payable set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_payable.source_type = 'purchase' and current_payable.source_id = purchase.id;

  insert into public.cash_movements (
    brand_id, cash_account_id, amount, occurred_on, document_number,
    source_type, source_id, reversed_movement_id
  )
  select
    movements.brand_id,
    movements.cash_account_id,
    -movements.amount,
    (now() at time zone 'Asia/Jakarta')::date,
    movements.document_number,
    movements.source_type,
    movements.source_id,
    movements.id
  from public.cash_movements as movements
  where movements.source_type = 'purchase' and movements.source_id = purchase.id;
end
$$;

create function public.set_product_model_archived(product_model_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.product_models as current_model
  set archived_at = case when archived then coalesce(current_model.archived_at, now()) end
  where current_model.id = set_product_model_archived.product_model_id;
  perform private.require_change(found);
end
$$;

create view private.product_model_costs as
  select
    models.id as product_model_id,
    models.brand_id,
    coalesce(cut.pieces, 0) as pieces,
    coalesce(fabric.cost, 0) as fabric_cost,
    round(coalesce(fabric.cost, 0) / nullif(cut.pieces, 0))::bigint as unit_cost
  from public.product_models as models
  left join lateral (
    select sum(results.quantity)::integer as pieces
    from public.cutting_results as results
    where results.product_model_id = models.id
  ) as cut on true
  left join lateral (
    select sum(round(usages.quantity * lots.unit_price))::bigint as cost
    from public.fabric_usages as usages
    join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
    where usages.product_model_id = models.id
  ) as fabric on true;

create function private.cutting_result_lines(product_model_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object('id', cut.id, 'name', cut.name, 'quantity', cut.quantity, 'sizes', cut.sizes)
    order by length(cut.code), cut.code, cut.name
  ), '[]')
  from (
    select
      colorways.id,
      colorways.code,
      concat_ws(' · ', colorways.code, colors.name) as name,
      sum(results.quantity) as quantity,
      jsonb_agg(
        jsonb_build_object('id', sizes.id, 'name', sizes.name, 'quantity', results.quantity)
        order by sizes.sort_order, sizes.name
      ) as sizes
    from public.cutting_results as results
    join public.sizes on sizes.id = results.size_id
    join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
    join public.colors on colors.id = colorways.color_id
    where results.product_model_id = cutting_result_lines.product_model_id
    group by colorways.id, colors.name
  ) as cut
$$;

create function private.fabric_usage_lines(product_model_id uuid, shows_cost boolean) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', usages.id,
      'purchase_id', lots.purchase_id,
      'code', lots.code,
      'name', concat_ws(' ', fabrics.vendor_code, fabrics.name),
      'detail', concat_ws(' ', colorways.code, colors.name),
      'unit', fabrics.unit,
      'quantity', usages.quantity,
      'unit_price', case when shows_cost then lots.unit_price end,
      'total_price', case when shows_cost then round(usages.quantity * lots.unit_price) end
    )
    order by
      fabrics.id <> models.main_fabric_id, fabrics.name, length(colorways.code), colorways.code, colors.name, lots.code
  ), '[]')
  from public.fabric_usages as usages
  join public.product_models as models on models.id = usages.product_model_id
  join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
  join public.fabrics on fabrics.id = lots.fabric_id
  join public.fabric_colorways as colorways on colorways.id = lots.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where usages.product_model_id = fabric_usage_lines.product_model_id
$$;

create function public.get_product_model(product_model_id uuid) returns table (
  id uuid,
  code text,
  period_name text,
  cutter_name text,
  main_fabric_name text,
  cut_on date,
  pieces integer,
  note text,
  created_at timestamptz,
  created_by_name text,
  archived_at timestamptz,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_void boolean,
  own_void_until timestamptz,
  results jsonb,
  usages jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_product_model.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(model.brand_id, '{cutting,fabric_warehouse,finance}');

  return query select
    model.id,
    model.code,
    (select periods.name from public.fiscal_periods as periods where periods.id = model.fiscal_period_id),
    (select cutters.name from public.cutters where cutters.id = model.cutter_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = model.main_fabric_id),
    model.cut_on,
    (select costs.pieces from private.product_model_costs as costs where costs.product_model_id = model.id),
    model.note,
    model.created_at,
    private.staff_name(model.created_by),
    model.archived_at,
    model.voided_at,
    private.staff_name(model.voided_by),
    model.void_reason,
    model.voided_at is null and (
      private.own_void_until(model.created_by, model.created_at) is not null
      or private.holds_permission(model.brand_id, 'void_transaction')
    ),
    case when model.voided_at is null then private.own_void_until(model.created_by, model.created_at) end,
    private.cutting_result_lines(model.id),
    private.fabric_usage_lines(model.id, private.holds_permission(model.brand_id, 'view_cost'));
end
$$;

create type public.product_model_status as enum ('in_use', 'archived', 'voided');
create type public.product_model_sort as enum ('newest', 'oldest', 'code', 'pieces');

create function public.list_product_models(
  brand_id uuid,
  search text default '',
  only_cutter_ids uuid[] default '{}',
  only_fabric_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_statuses public.product_model_status[] default '{}',
  cut_from date default null,
  cut_until date default null,
  sort public.product_model_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  cutter_name text,
  main_fabric_name text,
  cut_on date,
  pieces integer,
  unit_cost bigint,
  status public.product_model_status
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_product_models.search);
  shows_cost boolean := private.holds_permission(list_product_models.brand_id, 'view_cost');
begin
  perform private.require_brand(list_product_models.brand_id, '{cutting,fabric_warehouse,finance}');

  return query
  with shown as (
    select
      models.id,
      models.code,
      models.short_code,
      models.fiscal_period_id,
      models.cutter_id,
      models.main_fabric_id,
      models.cut_on,
      models.created_at,
      costs.pieces,
      case when shows_cost then costs.unit_cost end as unit_cost,
      (case
        when models.voided_at is not null then 'voided'
        when models.archived_at is not null then 'archived'
        else 'in_use'
      end)::public.product_model_status as status
    from public.product_models as models
    join private.product_model_costs as costs on costs.product_model_id = models.id
    where models.brand_id = list_product_models.brand_id
  ), sorted as (
    select
      shown.*,
      case sort
        when 'pieces' then -shown.pieces
        when 'code' then 0
        when 'oldest' then extract(epoch from shown.cut_on)
        else -extract(epoch from shown.cut_on)
      end as number_key,
      case when sort = 'code' then shown.code else '' end as text_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from shown.created_at) as time_key
    from shown
  )
  select
    sorted.id,
    sorted.code,
    case when exists (
      select from public.product_models as twins
      where twins.brand_id = list_product_models.brand_id
        and twins.code = sorted.code
        and twins.fiscal_period_id <> sorted.fiscal_period_id
        and twins.voided_at is null
    ) then (
      select right(periods.name, 2) from public.fiscal_periods as periods where periods.id = sorted.fiscal_period_id
    ) end,
    (select cutters.name from public.cutters where cutters.id = sorted.cutter_id),
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = sorted.main_fabric_id),
    sorted.cut_on,
    sorted.pieces,
    sorted.unit_cost,
    sorted.status
  from sorted
  where (sorted.code ilike pattern or sorted.short_code ilike pattern)
    and (cardinality(only_cutter_ids) = 0 or sorted.cutter_id = any (only_cutter_ids))
    and (cardinality(only_fabric_ids) = 0 or sorted.main_fabric_id = any (only_fabric_ids))
    and (
      cardinality(only_size_ids) = 0
      or exists (
        select from public.cutting_results as results
        where results.product_model_id = sorted.id and results.size_id = any (only_size_ids)
      )
    )
    and case
      when cardinality(only_statuses) = 0 then sorted.status = 'in_use'
      else sorted.status = any (only_statuses)
    end
    and (cut_from is null or sorted.cut_on >= cut_from)
    and (cut_until is null or sorted.cut_on <= cut_until)
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.time_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.preview_cutting(uuid, jsonb, uuid, uuid, text),
  public.record_cutting(uuid, uuid, uuid, date, uuid, text, jsonb, jsonb, text, uuid, uuid),
  public.void_cutting(uuid, text),
  public.set_product_model_archived(uuid, boolean),
  public.get_product_model(uuid),
  public.list_product_models(
    uuid, text, uuid[], uuid[], uuid[], public.product_model_status[], date, date,
    public.product_model_sort, uuid, integer
  )
to authenticated;
