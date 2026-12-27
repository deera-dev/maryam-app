create or replace view private.cut_fabrics as
  select
    usages.product_model_id,
    lots.fabric_id,
    usages.quantity,
    lots.unit_price,
    round(usages.quantity * lots.unit_price) as total,
    lots.fabric_id <> models.main_fabric_id and private.is_lining(lots.fabric_id) as is_lining,
    lots.fabric_colorway_id
  from public.fabric_usages as usages
  join public.fabric_lots as lots on lots.id = usages.fabric_lot_id
  join public.product_models as models on models.id = usages.product_model_id;

do $$
declare
  definition text := pg_get_functiondef('private.recorded_costs'::regproc);
  changes text[][] := array[
    ['cut.quantity desc, cut.name)', 'cut.quantity desc, cut.name, cut.color)'],
    ['fabrics.name, fabrics.unit, used.is_lining,', 'fabrics.name, colors.name as color, fabrics.unit, used.is_lining,'],
    [
      'join public.fabrics on fabrics.id = used.fabric_id',
      'join public.fabrics on fabrics.id = used.fabric_id
        join public.fabric_colorways as colorways on colorways.id = used.fabric_colorway_id
        join public.colors on colors.id = colorways.color_id'
    ],
    ['group by fabrics.id, used.is_lining, used.unit_price', 'group by fabrics.id, colors.id, used.is_lining, used.unit_price']
  ];
begin
  for place in 1 .. array_length(changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The function private.recorded_costs changed: % is not in it', changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  execute definition;
end
$$;
