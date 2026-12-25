create function private.merge_fabric_lines(lines jsonb) returns table (
  place bigint,
  fabric_id uuid,
  colorway_id uuid,
  is_panel boolean,
  quantity numeric,
  unit_price bigint,
  total_price bigint
)
language sql immutable set search_path = ''
as $$
  select
    merged.place,
    merged.fabric_id,
    merged.colorway_id,
    merged.is_panel,
    merged.quantity,
    merged.unit_price,
    round(merged.quantity * merged.unit_price)::bigint
  from (
    select
      min(entry.place) as place,
      line.fabric_id,
      line.colorway_id,
      line.unit = 'panel' as is_panel,
      private.to_fabric_quantity(sum(line.quantity), line.unit) as quantity,
      line.unit_price
    from jsonb_array_elements(merge_fabric_lines.lines) with ordinality as entry (value, place)
    cross join lateral jsonb_to_record(entry.value) as line (
      fabric_id uuid, colorway_id uuid, color_code text, color_name text,
      quantity numeric, unit public.quantity_unit, unit_price bigint
    )
    group by
      line.fabric_id, line.colorway_id, line.unit, line.unit_price,
      case when line.colorway_id is null then lower(concat(trim(line.color_code), '|', trim(line.color_name))) end
  ) as merged
$$;

create function public.preview_fabric_receipt(lines jsonb) returns table (
  yards numeric,
  panels numeric,
  total_price bigint
)
language sql immutable security invoker set search_path = ''
as $$
  select
    coalesce(sum(merged.quantity) filter (where not merged.is_panel), 0),
    coalesce(sum(merged.quantity) filter (where merged.is_panel), 0),
    coalesce(sum(merged.total_price), 0)::bigint
  from private.merge_fabric_lines(preview_fabric_receipt.lines) as merged
$$;

create function private.find_or_add_color(brand_id uuid, name text) returns uuid
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  color_id uuid;
begin
  insert into public.colors (brand_id, name)
  values (find_or_add_color.brand_id, trim(find_or_add_color.name))
  on conflict (brand_id, lower(name)) where archived_at is null do nothing
  returning colors.id into color_id;

  if color_id is null then
    select colors.id into color_id from public.colors
    where colors.brand_id = find_or_add_color.brand_id
      and lower(colors.name) = lower(trim(find_or_add_color.name))
      and colors.archived_at is null;
  end if;
  return color_id;
end
$$;

create function private.find_or_add_colorway(
  brand_id uuid,
  fabric_id uuid,
  code text,
  color_name text
) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  given_code text := private.clean_text(find_or_add_colorway.code);
  given_color_id uuid := private.find_or_add_color(
    find_or_add_colorway.brand_id, find_or_add_colorway.color_name
  );
  colorway_id uuid;
begin
  select colorways.id into colorway_id from public.fabric_colorways as colorways
  where colorways.fabric_id = find_or_add_colorway.fabric_id
    and colorways.color_id = given_color_id
    and colorways.archived_at is null
    and (given_code is null or lower(colorways.code) = lower(given_code))
  order by colorways.code nulls first
  limit 1;

  if colorway_id is null then
    insert into public.fabric_colorways (brand_id, fabric_id, color_id, code)
    values (find_or_add_colorway.brand_id, find_or_add_colorway.fabric_id, given_color_id, given_code)
    returning fabric_colorways.id into colorway_id;
  end if;
  return colorway_id;
end
$$;

create function private.add_missing_colorways(brand_id uuid, lines jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  line jsonb;
  filled jsonb := '[]';
begin
  for line in select entry.value from jsonb_array_elements(add_missing_colorways.lines) as entry loop
    if line ->> 'colorway_id' is null then
      line := line || jsonb_build_object('colorway_id', private.find_or_add_colorway(
        add_missing_colorways.brand_id,
        (line ->> 'fabric_id')::uuid,
        line ->> 'color_code',
        line ->> 'color_name'
      ));
    end if;
    filled := filled || line;
  end loop;
  return filled;
end
$$;

create function public.receive_fabrics(
  purchase_id uuid,
  brand_id uuid,
  supplier_id uuid,
  purchased_on date,
  lines jsonb,
  payment public.purchase_payment,
  new_fabrics jsonb default '[]',
  cash_account_id uuid default null,
  due_date date default null,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns text
language plpgsql security definer set search_path = ''
as $$
declare
  purchase_number text;
  filled_lines jsonb;
begin
  perform private.require_brand(receive_fabrics.brand_id, '{fabric_warehouse}');

  insert into public.fabrics (
    id, brand_id, supplier_id, fabric_type_id, vendor_code, name, short_code, unit
  )
  select
    added.id,
    receive_fabrics.brand_id,
    receive_fabrics.supplier_id,
    added.fabric_type_id,
    private.clean_text(added.vendor_code),
    trim(added.name),
    upper(trim(added.short_code)),
    added.unit
  from jsonb_to_recordset(receive_fabrics.new_fabrics) as added (
    id uuid, fabric_type_id uuid, vendor_code text, name text, short_code text, unit public.fabric_unit
  );

  perform from public.fabrics
  where fabrics.id in (
    select line.fabric_id from jsonb_to_recordset(receive_fabrics.lines) as line (fabric_id uuid)
  )
  order by fabrics.id
  for share;

  if exists (
    select from jsonb_to_recordset(receive_fabrics.lines) as line (fabric_id uuid)
    where not exists (
      select from public.fabrics
      where fabrics.id = line.fabric_id and fabrics.brand_id = receive_fabrics.brand_id
    )
  ) then
    raise exception 'This fabric belongs to another brand' using errcode = '42501';
  end if;
  if exists (
    select from jsonb_to_recordset(receive_fabrics.lines) as line (fabric_id uuid, unit public.quantity_unit)
    join public.fabrics on fabrics.id = line.fabric_id
    where (fabrics.unit = 'panel') is distinct from (line.unit = 'panel')
  ) then
    raise exception 'This fabric is counted in another unit' using errcode = 'FB003';
  end if;

  filled_lines := private.add_missing_colorways(receive_fabrics.brand_id, receive_fabrics.lines);
  if exists (
    select from private.merge_fabric_lines(filled_lines) as merged
    group by merged.colorway_id having count(*) > 1
  ) then
    raise exception 'One color has two prices' using errcode = 'FB004';
  end if;

  purchase_number := private.add_purchase(
    receive_fabrics.purchase_id,
    receive_fabrics.brand_id,
    'fabric',
    receive_fabrics.supplier_id,
    receive_fabrics.purchased_on,
    receive_fabrics.payment,
    receive_fabrics.cash_account_id,
    receive_fabrics.due_date,
    (select preview.total_price from public.preview_fabric_receipt(filled_lines) as preview),
    receive_fabrics.note
  );

  insert into public.fabric_lots (
    brand_id, purchase_id, fabric_id, fabric_colorway_id, code, quantity, unit_price, total_price
  )
  select
    receive_fabrics.brand_id,
    receive_fabrics.purchase_id,
    merged.fabric_id,
    merged.colorway_id,
    purchase_number || '-' || row_number() over (order by merged.place),
    merged.quantity,
    merged.unit_price,
    merged.total_price
  from private.merge_fabric_lines(filled_lines) as merged;

  perform private.finish_draft(receive_fabrics.draft_id, receive_fabrics.editing_key);
  return purchase_number;
end
$$;

create function private.free_short_code(brand_id uuid, name text, taken text[]) returns text
language sql stable set search_path = ''
as $$
  with letters as (
    select letter, place, letter = any ('{A,E,I,O,U}') as is_vowel
    from regexp_split_to_table(
      left(regexp_replace(upper(free_short_code.name), '[^A-Z]', '', 'g'), 20), ''
    ) with ordinality as letters (letter, place)
  )
  select first.letter || second.letter || third.letter
  from letters as first
  join letters as second on second.place > first.place
  join letters as third on third.place > second.place
  where first.place = 1
    and first.letter || second.letter || third.letter <> all (free_short_code.taken)
    and not exists (
      select from public.fabrics
      where fabrics.brand_id = free_short_code.brand_id
        and fabrics.short_code = first.letter || second.letter || third.letter
    )
  order by second.is_vowel::integer + third.is_vowel::integer, second.place, third.place
  limit 1
$$;

create or replace function public.suggest_short_code(brand_id uuid, name text) returns text
language sql stable security invoker set search_path = ''
as $$ select private.free_short_code(suggest_short_code.brand_id, suggest_short_code.name, '{}') $$;

create function public.suggest_short_codes(
  brand_id uuid,
  names text[],
  taken text[] default '{}'
) returns text[]
language plpgsql stable security invoker set search_path = ''
as $$
declare
  given_name text;
  suggested text;
  suggestions text[] := '{}';
begin
  foreach given_name in array suggest_short_codes.names loop
    suggested := private.free_short_code(
      suggest_short_codes.brand_id, given_name, suggest_short_codes.taken || array_remove(suggestions, null)
    );
    suggestions := suggestions || array[suggested];
  end loop;
  return suggestions;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  private.merge_fabric_lines(jsonb),
  private.free_short_code(uuid, text, text[])
to authenticated;
grant execute on function
  public.preview_fabric_receipt(jsonb),
  public.receive_fabrics(
    uuid, uuid, uuid, date, jsonb, public.purchase_payment, jsonb, uuid, date, text, uuid, uuid
  ),
  public.suggest_short_codes(uuid, text[], text[])
to authenticated;
