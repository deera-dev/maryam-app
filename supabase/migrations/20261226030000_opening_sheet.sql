create function public.get_opening_sheet(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(get_opening_sheet.brand_id, '{distribution}');

  return jsonb_build_object(
    'sizes', coalesce((
      select jsonb_agg(jsonb_build_object('id', sizes.id, 'name', sizes.name) order by sizes.sort_order, sizes.name)
      from public.sizes
      where sizes.brand_id = get_opening_sheet.brand_id and (
        sizes.archived_at is null or exists (
          select from public.product_items as items
          join public.product_models as models on models.id = items.product_model_id
          where items.size_id = sizes.id and models.voided_at is null and models.archived_at is null
        )
      )
    ), '[]'),
    'colors', coalesce((
      select jsonb_agg(jsonb_build_object('id', colors.id, 'name', colors.name) order by colors.name)
      from public.colors
      where colors.brand_id = get_opening_sheet.brand_id and colors.archived_at is null
    ), '[]'),
    'cutters', coalesce((
      select jsonb_agg(jsonb_build_object('id', cutters.id, 'initials', cutters.initials) order by cutters.initials)
      from public.cutters
      where cutters.brand_id = get_opening_sheet.brand_id
    ), '[]'),
    'fabrics', coalesce((
      select jsonb_agg(jsonb_build_object('id', fabrics.id, 'short_code', fabrics.short_code) order by fabrics.short_code)
      from public.fabrics
      where fabrics.brand_id = get_opening_sheet.brand_id
    ), '[]'),
    'models', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', models.id,
          'code', models.code,
          'period_label', private.period_label(models.id),
          'fabric_name', fabrics.name,
          'is_cut', exists (
            select from public.cutting_results as results where results.product_model_id = models.id
          ),
          'opened_location_ids', array(
            select openings.location_id from public.stock_openings as openings
            where openings.product_model_id = models.id and openings.voided_at is null
          ),
          'colorways', (
            select coalesce(jsonb_agg(
              jsonb_build_object(
                'id', shown.id, 'name', shown.color_name, 'plain_name', shown.plain_color_name, 'size_ids', shown.size_ids
              )
              order by shown.color_order
            ), '[]')
            from (
              select
                items.fabric_colorway_id as id,
                names.color_name,
                names.plain_color_name,
                names.color_order,
                array_agg(items.size_id) as size_ids
              from public.product_items as items
              join private.product_item_names as names on names.id = items.id
              where items.product_model_id = models.id and items.fabric_colorway_id is not null
              group by items.fabric_colorway_id, names.color_name, names.plain_color_name, names.color_order
            ) as shown
          )
        )
        order by models.cut_on desc, models.code
      )
      from public.product_models as models
      join public.fabrics on fabrics.id = models.main_fabric_id
      where models.brand_id = get_opening_sheet.brand_id and models.voided_at is null and models.archived_at is null
    ), '[]')
  );
end
$$;

create function public.record_opening_stocks(
  brand_id uuid,
  location_id uuid,
  openings jsonb,
  past_models jsonb default '[]',
  new_colors jsonb default '[]',
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  past_model record;
  opening record;
begin
  perform private.require_brand(record_opening_stocks.brand_id, '{distribution}');
  if jsonb_array_length(record_opening_stocks.openings) = 0 then
    raise exception 'Opening stock needs a code' using errcode = 'ST005';
  end if;

  if jsonb_array_length(record_opening_stocks.new_colors) > 0 then
    perform private.require_brand(record_opening_stocks.brand_id, '{}');
    insert into public.colors (id, brand_id, name)
    select added.id, record_opening_stocks.brand_id, trim(added.name)
    from jsonb_to_recordset(record_opening_stocks.new_colors) as added (id uuid, name text);
  end if;

  for past_model in
    select added.* from jsonb_to_recordset(record_opening_stocks.past_models) as added (
      id uuid, cutter_id uuid, sequence_number integer, main_fabric_id uuid, cut_on date
    )
    order by added.cutter_id, added.sequence_number
  loop
    perform public.record_past_model(
      past_model.id,
      record_opening_stocks.brand_id,
      past_model.cutter_id,
      past_model.sequence_number,
      past_model.main_fabric_id,
      past_model.cut_on
    );
  end loop;

  for opening in
    select entered.* from jsonb_to_recordset(record_opening_stocks.openings) as entered (
      product_model_id uuid, pieces jsonb
    )
    order by entered.product_model_id
  loop
    perform public.record_opening_stock(
      gen_random_uuid(),
      record_opening_stocks.brand_id,
      record_opening_stocks.location_id,
      opening.product_model_id,
      opening.pieces,
      record_opening_stocks.note
    );
  end loop;

  perform private.finish_draft(record_opening_stocks.draft_id, record_opening_stocks.editing_key);
end
$$;

grant execute on function
  public.get_opening_sheet(uuid),
  public.record_opening_stocks(uuid, uuid, jsonb, jsonb, jsonb, text, uuid, uuid)
to authenticated;
