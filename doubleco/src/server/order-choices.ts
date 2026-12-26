import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { looseName } from './codes'
import { read } from './database'

async function readChoices() {
  const brand_id = await brandId()
  const [fabrics, sizes, cutters, patterns] = await Promise.all([
    read(
      supabase
        .from('fabrics')
        .select('id, name, short_code')
        .eq('brand_id', brand_id)
        .is('archived_at', null)
        .order('name'),
    ),
    read(
      supabase
        .from('sizes')
        .select('id, name')
        .eq('brand_id', brand_id)
        .is('archived_at', null)
        .order('sort_order')
        .order('name'),
    ),
    read(
      supabase
        .from('cutters')
        .select('id, name')
        .eq('brand_id', brand_id)
        .is('archived_at', null)
        .order('name'),
    ),
    read(supabase.rpc('list_pattern_codes', { brand_id })),
  ])
  return { fabrics, sizes, cutters, patterns }
}

export async function showChoices() {
  const { fabrics, sizes, cutters, patterns } = await readChoices()
  return {
    products: [],
    fabrics: fabrics.map((fabric) => ({
      id: fabric.id,
      name: fabric.name,
      kind: 'motif',
      code: fabric.short_code,
      colors: [],
    })),
    sizes,
    cutters,
    patterns: patterns.map((code) => ({ id: code, code })),
  }
}

export async function previewNumber(typed: {
  id?: string | undefined
  cutter: string
  fabric: string
  fabricCode: string | null
}) {
  const choices = await readChoices()
  const named = <Choice extends { name: string }>(list: Choice[], name: string) =>
    list.find((choice) => looseName(choice.name) === looseName(name))
  const cutter = named(choices.cutters, typed.cutter)
  const fabric = named(choices.fabrics, typed.fabric)
  if (!cutter || !fabric) return { number: null }
  const number = await read(
    supabase.rpc('preview_work_order_code', {
      brand_id: await brandId(),
      cutter_id: cutter.id,
      main_fabric_id: fabric.id,
      ...(typed.fabricCode?.length === 3 ? { short_code: typed.fabricCode } : {}),
      ...(typed.id ? { work_order_id: typed.id } : {}),
    }),
  )
  return { number }
}
