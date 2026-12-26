create function public.list_models_for_supplies(brand_id uuid) returns table (
  id uuid,
  code text,
  cut_on date,
  pieces integer,
  has_supplies boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_models_for_supplies.brand_id, '{}');
  return query
  select
    models.id,
    models.code,
    models.cut_on,
    coalesce((
      select sum(results.quantity) from public.cutting_results as results where results.product_model_id = models.id
    ), 0)::integer,
    exists (
      select from public.supply_usages as usages
      where usages.product_model_id = models.id and usages.voided_at is null
    )
  from public.product_models as models
  where models.brand_id = list_models_for_supplies.brand_id
    and models.voided_at is null
    and models.archived_at is null
  order by models.cut_on desc, models.code;
end
$$;

create function public.list_supplies_left(brand_id uuid) returns table (id uuid, remaining numeric)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_supplies_left.brand_id, '{}');
  return query
  select supplies.id, coalesce(sum(stock.remaining), 0)
  from public.supplies
  left join private.supply_stock as stock on stock.supply_id = supplies.id
  where supplies.brand_id = list_supplies_left.brand_id and supplies.archived_at is null
  group by supplies.id;
end
$$;

create function public.record_model_supplies(
  brand_id uuid,
  save_id uuid,
  used_on date,
  usages jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model_ids uuid[];
  added public.supply_usages;
begin
  perform private.require_brand(record_model_supplies.brand_id, '{}');
  if jsonb_array_length(record_model_supplies.usages) not between 1 and 300 then
    raise exception 'A usage needs supplies' using errcode = 'SP002';
  end if;
  if record_model_supplies.used_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A usage cannot be in the future' using errcode = 'SP003';
  end if;

  select array_agg(distinct entered.product_model_id) into model_ids
  from jsonb_to_recordset(record_model_supplies.usages) as entered (product_model_id uuid);

  perform from public.product_models as models where models.id = any (model_ids) order by models.id for share;
  if exists (
    select from unnest(model_ids) as wanted (id)
    left join public.product_models as models
      on models.id = wanted.id and models.brand_id = record_model_supplies.brand_id
    where models.id is null
  ) then
    raise exception 'This model belongs to another brand' using errcode = '42501';
  end if;
  if exists (select from public.product_models as models where models.id = any (model_ids) and models.voided_at is not null) then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;

  perform private.lock_supply_lots(array(
    select distinct entered.supply_id
    from jsonb_to_recordset(record_model_supplies.usages) as entered (supply_id uuid)
  ));

  for added in
    select * from jsonb_populate_recordset(null::public.supply_usages, record_model_supplies.usages)
  loop
    added.id := md5(concat_ws(' ', record_model_supplies.save_id, added.product_model_id, added.supply_id))::uuid;
    added.brand_id := record_model_supplies.brand_id;
    added.used_on := record_model_supplies.used_on;
    added.note := private.clean_text(record_model_supplies.note);
    perform private.add_supply_usage(added);
  end loop;

  perform private.finish_draft(record_model_supplies.draft_id, record_model_supplies.editing_key);
end
$$;

revoke execute on function public.list_models_for_supplies, public.list_supplies_left, public.record_model_supplies
from public, anon;
grant execute on function public.list_models_for_supplies, public.list_supplies_left, public.record_model_supplies
to authenticated;
