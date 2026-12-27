import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { CuttingOutput } from './cutting-rules'
import type { FabricUsage } from './fabric-usages'

const previewRules = z.object({
  fabric_id: z.string().nullable(),
  fabric_short_code: z.string().nullable(),
  code: z.string().nullable(),
  colorways: z.array(
    z.object({
      colorway_id: z.string(),
      wanted: z.number(),
      missing: z.number(),
      lots: z.array(
        z.object({
          lot_id: z.string(),
          code: z.string(),
          purchased_on: z.string(),
          remaining: z.number(),
          quantity: z.number(),
        }),
      ),
    }),
  ),
})

export type CuttingPreview = z.infer<typeof previewRules>
export type ColorwayPreview = CuttingPreview['colorways'][number]

type PreviewedCut = {
  product_model_id?: string
  usages: FabricUsage[]
  cutter_id: string
  main_fabric_id: string
  short_code: string
}

export async function previewCutting(
  client: AppClient,
  brandId: string,
  { usages, cutter_id, main_fabric_id, short_code, product_model_id }: PreviewedCut,
) {
  const { data, error } = await client
    .rpc('preview_cutting', {
      brand_id: brandId,
      usages,
      ...(cutter_id ? { cutter_id } : {}),
      ...(main_fabric_id ? { main_fabric_id } : {}),
      ...(short_code ? { short_code } : {}),
      ...(product_model_id ? { product_model_id } : {}),
    })
    .single()
  if (error) throw error
  return previewRules.parse(data)
}

function keepMainColors({ fabrics, results }: CuttingOutput, mainFabricId: string) {
  const main = fabrics.fabrics.find(({ fabric_id }) => fabric_id === mainFabricId)
  const used = fabrics.usages.filter(
    ({ colorway_id }) => main && colorway_id in main.colorways,
  )
  return results.filter((cut) =>
    used.some(({ colorway_id }) => colorway_id === cut.colorway_id),
  )
}

function wageOf({ spreads, own_rate }: CuttingOutput) {
  return {
    ...(spreads ? { spreads } : {}),
    ...(spreads && own_rate ? { own_rate } : {}),
  }
}

export async function recordCutting(
  client: AppClient,
  ids: { brand_id: string; product_model_id: string; work_order_id?: string },
  values: CuttingOutput,
  draft: DraftKey,
) {
  const { usages } = values.fabrics
  const { fabric_id, fabric_short_code } = await previewCutting(client, ids.brand_id, {
    ...values,
    usages,
  })
  const { error } = await client.rpc('record_cutting', {
    ...ids,
    cutter_id: values.cutter_id,
    cut_on: values.cut_on,
    main_fabric_id: fabric_id ?? '',
    short_code: fabric_short_code ?? '',
    usages,
    results: keepMainColors(values, fabric_id ?? ''),
    note: values.note,
    ...wageOf(values),
    ...draft,
  })
  if (error) throw error
}

const recordedRules = z.object({
  id: z.string(),
  code: z.string(),
  cutter_id: z.string(),
  main_fabric_id: z.string(),
  cut_on: z.string(),
  note: z.string().nullable(),
  spreads: z.number().nullable(),
  own_rate: z.number().nullable(),
  is_voided: z.boolean(),
  is_uncolored: z.boolean(),
  usages: z.array(
    z.object({
      fabric_id: z.string(),
      unit: z.enum(['yard', 'panel']),
      colorway_id: z.string(),
      lot_id: z.string(),
      quantity: z.number(),
    }),
  ),
  results: z.array(
    z.object({
      id: z.string(),
      sizes: z.array(z.object({ id: z.string(), quantity: z.number() })),
    }),
  ),
})

export type RecordedCut = z.infer<typeof recordedRules>

export async function getCutting(client: AppClient, modelId: string) {
  const { data, error } = await client.rpc('get_cutting', { product_model_id: modelId })
  if (error) throw error
  return recordedRules.nullable().parse(data)
}

export async function correctCutting(
  client: AppClient,
  cut: RecordedCut,
  values: CuttingOutput,
  draft: DraftKey,
) {
  const { usages } = values.fabrics
  const { error } = await client.rpc('correct_cutting', {
    product_model_id: cut.id,
    cut_on: values.cut_on,
    usages,
    results:
      usages.length > 0 && !cut.is_uncolored
        ? keepMainColors(values, values.main_fabric_id)
        : values.results,
    note: values.note,
    reason: values.reason,
    ...wageOf(values),
    ...draft,
  })
  if (error) throw error
}
