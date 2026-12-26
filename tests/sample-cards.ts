import { runSql } from './run-sql'
import { addCut, addSewer } from './sample-brand'

export function addCards(subdomain: string, amount: number) {
  addCut(subdomain)
  addSewer(subdomain)
  runSql(`
    with model as (
      select models.id, models.brand_id from public.product_models as models
      join public.brands on brands.id = models.brand_id and brands.subdomain = '${subdomain}'
    ), wages as (
      insert into public.product_model_wages (brand_id, product_model_id, level) select brand_id, id, 'medium' from model
    ), cards as (
      insert into public.sewing_cards (brand_id, number, product_model_id, size_id, taken_on, wage_rate)
      select
        model.brand_id, 'KJ-2612-' || lpad(place::text, 4, '0'), model.id,
        (select id from public.sizes where sizes.brand_id = model.brand_id and sizes.name = 'Midi'), '2026-12-20', 2000
      from model cross join generate_series(1, ${amount}) as place
      returning id, brand_id, product_model_id, size_id
    )
    insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
    select cards.brand_id, cards.id, results.id, 6
    from cards join public.cutting_results as results
      on results.product_model_id = cards.product_model_id and results.size_id = cards.size_id
  `)
}
