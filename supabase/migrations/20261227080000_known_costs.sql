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

create function private.patch_view(target regclass, changes text[][], options text default '') returns void
language plpgsql set search_path = ''
as $$
declare
  definition text := pg_get_viewdef(patch_view.target);
begin
  for place in 1 .. array_length(patch_view.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The view % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  execute format('create or replace view %s %s as %s', patch_view.target, patch_view.options, definition);
end
$$;

alter table public.product_model_costs
  add column known_cost bigint check (known_cost between 0 and 100000000000),
  add column without_supplies boolean not null default false,
  add column without_finishing boolean not null default false;

insert into private.draft_forms (form_name, roles) values ('cost_sheet', '{}');
insert into private.secret_columns select 'product_model_costs', 'known_cost', 'view_cost';

select private.patch_view('private.product_model_costs', array[
  [
    'public.product_models models
     LEFT JOIN LATERAL ( SELECT (sum(results.quantity))',
    '(public.product_models models
     LEFT JOIN public.product_model_costs kept ON (kept.product_model_id = models.id))
     LEFT JOIN LATERAL ( SELECT (sum(results.quantity))'
  ],
  [
    '        CASE
            WHEN (missing.unpriced = 0) THEN (round(((spent.total)::numeric / (NULLIF(divided.pieces, 0))::numeric)))::bigint
            ELSE NULL::bigint
        END AS unit_cost',
    '        COALESCE(kept.known_cost, CASE
            WHEN (missing.unpriced = 0) THEN (round(((spent.total)::numeric / (NULLIF(divided.pieces, 0))::numeric)))::bigint
            ELSE NULL::bigint
        END) AS unit_cost'
  ],
  ['    outcome.is_final,
', '    (outcome.is_final OR kept.known_cost IS NOT NULL) AS is_final,
'],
  ['WHEN (outcome.is_final AND (missing.unpriced = 0))', 'WHEN (outcome.is_final AND (missing.unpriced = 0) AND kept.known_cost IS NULL)'],
  ['    spent.cutting_cost
   FROM', '    spent.cutting_cost,
    kept.known_cost,
    COALESCE(kept.without_supplies, false) AS without_supplies,
    COALESCE(kept.without_finishing, false) AS without_finishing
   FROM']
]);

select private.patch_view('private.full_model_costs', array[
  ['    missing.gaps
   FROM', '    missing.gaps,
    costs.known_cost
   FROM'],
  ['WHEN (costs.unpriced > 0)', 'WHEN (costs.known_cost IS NULL AND costs.unpriced > 0)'],
  ['WHEN (costs.cutting_cost = 0)', 'WHEN (costs.known_cost IS NULL AND costs.cutting_cost = 0)'],
  ['WHEN (costs.sewing_cost = 0)', 'WHEN (costs.known_cost IS NULL AND costs.sewing_cost = 0)'],
  ['WHEN (costs.finishing_cost = 0)', 'WHEN (costs.known_cost IS NULL AND NOT costs.without_finishing AND costs.finishing_cost = 0)'],
  [
    'WHEN (NOT (EXISTS ( SELECT
                       FROM public.fabric_usages usages
                      WHERE (usages.product_model_id = models.id))))',
    'WHEN (costs.known_cost IS NULL AND NOT (EXISTS ( SELECT
                       FROM public.fabric_usages usages
                      WHERE (usages.product_model_id = models.id))))'
  ],
  [
    'WHEN (NOT (EXISTS ( SELECT
                       FROM public.supply_usages usages',
    'WHEN (costs.known_cost IS NULL AND NOT costs.without_supplies AND NOT (EXISTS ( SELECT
                       FROM public.supply_usages usages'
  ]
]);

select private.patch_function('private.profit_report', array[
  ['costs.unit_cost is not null and costs.fabric_cost > 0 and costs.unpriced = 0 as is_costed',
   'costs.known_cost is not null or (costs.unit_cost is not null and costs.fabric_cost > 0 and costs.unpriced = 0) as is_costed']
]);
select private.patch_function('private.rejects_report', array[
  ['costs.total_cost::numeric / nullif(costs.pieces, 0) as per_piece',
   'coalesce(costs.known_cost, costs.total_cost::numeric / nullif(costs.pieces, 0)) as per_piece']
]);
select private.patch_function('public.list_product_costs', array[
  ['and costs.pieces > 0', 'and (
        costs.pieces > 0
        or not exists (select from public.cutting_results as results where results.product_model_id = models.id)
      )']
]);
select private.patch_function('public.get_product_costs', array[
  ['''note'', kept.note
', '''note'', kept.note,
        ''known_cost'', kept.known_cost, ''without_supplies'', kept.without_supplies, ''without_finishing'', kept.without_finishing
']
]);
select private.patch_function('public.save_product_costs', array[
  ['editing_key uuid DEFAULT NULL::uuid)', 'editing_key uuid DEFAULT NULL::uuid, known_cost bigint DEFAULT NULL::bigint, without_supplies boolean DEFAULT false, without_finishing boolean DEFAULT false)'],
  ['basis, lining_cost, embroidery_cost, note
  )', 'basis, lining_cost, embroidery_cost, note, known_cost, without_supplies, without_finishing
  )'],
  ['    private.clean_text(save_product_costs.note)
', '    private.clean_text(save_product_costs.note),
    save_product_costs.known_cost, save_product_costs.without_supplies, save_product_costs.without_finishing
'],
  ['    note = excluded.note;', '    note = excluded.note,
    known_cost = excluded.known_cost,
    without_supplies = excluded.without_supplies,
    without_finishing = excluded.without_finishing;']
], true);
revoke execute on function public.save_product_costs(uuid, public.cost_basis, bigint, bigint, text, uuid, uuid, bigint, boolean, boolean) from public, anon;
grant execute on function public.save_product_costs(uuid, public.cost_basis, bigint, bigint, text, uuid, uuid, bigint, boolean, boolean) to authenticated;

create function public.get_cost_sheet(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(get_cost_sheet.brand_id, '{}');
  perform private.require_permission(get_cost_sheet.brand_id, 'view_cost');

  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', models.id,
        'code', models.code,
        'period_label', private.period_label(models.id),
        'fabric_name', fabrics.name,
        'is_total', coalesce(kept.basis = 'total', false),
        'known_cost', kept.known_cost,
        'lining_cost', coalesce(kept.lining_cost, 0),
        'embroidery_cost', coalesce(kept.embroidery_cost, 0),
        'without_supplies', costs.without_supplies,
        'without_finishing', costs.without_finishing,
        'is_missing', array_remove(costs.gaps, 'fixed_cost') <> '{}'
      )
      order by models.cut_on desc, models.code
    )
    from public.product_models as models
    join public.fabrics on fabrics.id = models.main_fabric_id
    join (
      select fuller.product_model_id, fuller.gaps, plain.without_supplies, plain.without_finishing
      from private.full_model_costs as fuller
      join private.product_model_costs as plain on plain.product_model_id = fuller.product_model_id
      where fuller.brand_id = get_cost_sheet.brand_id
    ) as costs on costs.product_model_id = models.id
    left join public.product_model_costs as kept on kept.product_model_id = models.id
    where models.brand_id = get_cost_sheet.brand_id and models.voided_at is null and models.archived_at is null
  ), '[]');
end
$$;

create function public.save_cost_sheet(brand_id uuid, costs jsonb, draft_id uuid default null, editing_key uuid default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  typed record;
begin
  perform private.require_brand(save_cost_sheet.brand_id, '{}');
  perform private.require_permission(save_cost_sheet.brand_id, 'view_cost');
  if jsonb_array_length(save_cost_sheet.costs) = 0 then
    raise exception 'There is nothing to save' using errcode = '23514';
  end if;

  for typed in
    select * from jsonb_to_recordset(save_cost_sheet.costs) as entered (
      product_model_id uuid, known_cost bigint, lining_cost bigint, embroidery_cost bigint,
      without_supplies boolean, without_finishing boolean
    )
    order by entered.product_model_id
  loop
    perform private.lock_kept_model(save_cost_sheet.brand_id, typed.product_model_id);
    if coalesce(typed.lining_cost, typed.embroidery_cost) is not null and exists (
      select from public.product_model_costs as kept
      where kept.product_model_id = typed.product_model_id and kept.basis = 'total'
        and kept.lining_cost + kept.embroidery_cost > 0
    ) then
      raise exception 'The costs of this model were typed as a total' using errcode = 'MC001';
    end if;
    insert into public.product_model_costs as kept (
      brand_id, product_model_id, basis, known_cost, lining_cost, embroidery_cost, without_supplies, without_finishing
    )
    values (
      save_cost_sheet.brand_id, typed.product_model_id, 'per_piece', typed.known_cost,
      coalesce(typed.lining_cost, 0), coalesce(typed.embroidery_cost, 0),
      coalesce(typed.without_supplies, false), coalesce(typed.without_finishing, false)
    )
    on conflict on constraint product_model_costs_product_model_id_key do update set
      basis = case
        when coalesce(typed.lining_cost, typed.embroidery_cost) is not null then 'per_piece'::public.cost_basis
        else kept.basis
      end,
      known_cost = coalesce(typed.known_cost, kept.known_cost),
      lining_cost = coalesce(typed.lining_cost, kept.lining_cost),
      embroidery_cost = coalesce(typed.embroidery_cost, kept.embroidery_cost),
      without_supplies = coalesce(typed.without_supplies, kept.without_supplies),
      without_finishing = coalesce(typed.without_finishing, kept.without_finishing);
  end loop;

  perform private.finish_draft(save_cost_sheet.draft_id, save_cost_sheet.editing_key);
end
$$;
revoke execute on function public.get_cost_sheet(uuid), public.save_cost_sheet(uuid, jsonb, uuid, uuid) from public, anon;
grant execute on function public.get_cost_sheet(uuid), public.save_cost_sheet(uuid, jsonb, uuid, uuid) to authenticated;

drop function private.patch_view(regclass, text[], text);
drop function private.patch_function(text, text[], boolean);
