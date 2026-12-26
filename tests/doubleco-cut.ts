import { runSql } from './run-sql'
import { addStock } from './sample-brand'

export function addDoublecoCut(subdomain: string) {
  addStock(subdomain)
  runSql(`
    with brand as (select id from public.brands where subdomain = '${subdomain}'),
    unknown as (
      insert into public.colors (brand_id, name) select id, 'Belum dicatat' from brand returning id, brand_id
    ), colorway as (
      insert into public.fabric_colorways (brand_id, fabric_id, color_id)
      select unknown.brand_id, fabrics.id, unknown.id
      from unknown join public.fabrics on fabrics.brand_id = unknown.brand_id
      returning id, fabric_id
    ), period as (
      insert into public.fiscal_periods (brand_id, name, starts_on)
      select id, '2026', '2026-01-01' from brand
      returning id, brand_id
    ), model as (
      insert into public.product_models (
        brand_id, fiscal_period_id, cutter_id, sequence_number, main_fabric_id, short_code, code, cut_on,
        is_counted_by_cards
      )
      select period.brand_id, period.id, cutters.id, place, colorway.fabric_id, 'WLF', 'W-00' || place || '-WLF',
        '2026-12-20', true
      from period
      join public.cutters on cutters.brand_id = period.brand_id
      cross join colorway
      cross join generate_series(1, 2) as place
      returning id, brand_id
    )
    insert into public.cutting_results (brand_id, product_model_id, fabric_colorway_id, size_id, quantity)
    select model.brand_id, model.id, colorway.id, sizes.id, 10
    from model cross join colorway join public.sizes on sizes.brand_id = model.brand_id
  `)
}
