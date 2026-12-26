import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { byCode } from './codes'
import { read } from './database'
import { today } from './days'
import { categoryOf } from './levels'
import { amountsOn, listRates, showRates } from './wage-rates'

const unrecordedColor = 'Belum dicatat'

async function listProducts() {
  const brand_id = await brandId()
  const [models, orders] = await Promise.all([
    read(
      supabase
        .from('product_models')
        .select(
          'id, code, work_order_id, archived_at, created_at, product_model_wages(level)',
        )
        .eq('brand_id', brand_id)
        .is('voided_at', null)
        .order('created_at', { ascending: false }),
    ),
    read(
      supabase
        .from('work_orders')
        .select('id, code, created_at, work_order_wages(level)')
        .eq('brand_id', brand_id)
        .is('voided_at', null)
        .order('created_at', { ascending: false }),
    ),
  ])
  const cutOrders = new Set(models.map((model) => model.work_order_id))
  return [
    ...orders
      .filter((order) => !cutOrders.has(order.id))
      .map((order) => ({
        ...order,
        level: order.work_order_wages[0]?.level,
        isActive: true,
      })),
    ...models.map((model) => ({
      ...model,
      id: model.work_order_id ?? model.id,
      level: model.product_model_wages[0]?.level,
      isActive: model.archived_at === null,
    })),
  ].map((product) => ({
    id: product.id,
    code: product.code,
    name: null,
    category: product.level ? categoryOf(product.level) : null,
    defaultPatternId: null,
    isActive: product.isActive,
  }))
}

async function listFabrics() {
  const fabrics = await read(
    supabase
      .from('fabrics')
      .select(
        'id, name, short_code, archived_at, fabric_colorways(id, code, archived_at, colors(name))',
      )
      .eq('brand_id', await brandId())
      .order('name'),
  )
  return fabrics.map((fabric) => ({
    id: fabric.id,
    name: fabric.name,
    kind: 'motif',
    code: fabric.short_code,
    isActive: fabric.archived_at === null,
    series: [
      {
        id: fabric.id,
        name: fabric.name,
        isActive: true,
        colors: fabric.fabric_colorways
          .filter((colorway) => colorway.colors?.name !== unrecordedColor)
          .map((colorway) => ({
            id: colorway.id,
            name: [colorway.code, colorway.colors?.name].filter(Boolean).join(' · '),
            isActive: colorway.archived_at === null,
          }))
          .toSorted((a, b) => a.name.localeCompare(b.name)),
      },
    ],
  }))
}

export async function showMasterData() {
  const brand_id = await brandId()
  const [products, fabrics, sizes, workshops, patterns, rates] = await Promise.all([
    listProducts(),
    listFabrics(),
    read(
      supabase
        .from('sizes')
        .select('id, name, sort_order, archived_at')
        .eq('brand_id', brand_id)
        .order('sort_order')
        .order('name'),
    ),
    read(
      supabase
        .from('sewing_workshops')
        .select('id, code, name, archived_at')
        .eq('brand_id', brand_id),
    ),
    read(supabase.rpc('list_pattern_codes', { brand_id })),
    listRates(),
  ])
  return {
    products,
    patterns: patterns.map((code) => ({ id: code, code, notes: null, isActive: true })),
    fabrics,
    sizes: sizes.map((size) => ({
      id: size.id,
      name: size.name,
      sortOrder: size.sort_order,
      isActive: size.archived_at === null,
    })),
    cmts: workshops.toSorted(byCode).map((workshop) => ({
      id: workshop.id,
      code: workshop.code,
      name: workshop.name,
      rates: amountsOn(
        rates.filter((rate) => rate.sewing_workshop_id === workshop.id),
        today(),
      ),
      isActive: workshop.archived_at === null,
    })),
    wageRates: showRates(rates.filter((rate) => rate.sewing_workshop_id === null)),
  }
}
