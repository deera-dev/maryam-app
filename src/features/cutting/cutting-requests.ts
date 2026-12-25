import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import type { CuttingOutput } from './cutting-rules'
import type { FabricUsage } from './used-fabrics'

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
  usages: FabricUsage[]
  cutter_id: string
  main_fabric_id: string
  short_code: string
}

export async function previewCutting(
  client: AppClient,
  brandId: string,
  { usages, cutter_id, main_fabric_id, short_code }: PreviewedCut,
) {
  const { data, error } = await client
    .rpc('preview_cutting', {
      brand_id: brandId,
      usages,
      ...(cutter_id ? { cutter_id } : {}),
      ...(main_fabric_id ? { main_fabric_id } : {}),
      ...(short_code ? { short_code } : {}),
    })
    .single()
  if (error) throw error
  return previewRules.parse(data)
}

export async function recordCutting(
  client: AppClient,
  ids: { brand_id: string; product_model_id: string },
  values: CuttingOutput,
  draft: DraftKey,
) {
  const { usages, fabrics } = values.fabrics
  const { fabric_id, fabric_short_code } = await previewCutting(client, ids.brand_id, {
    ...values,
    usages,
  })
  const main = fabrics.find((fabric) => fabric.fabric_id === fabric_id)
  const colors = usages.filter(({ colorway_id }) => main && colorway_id in main.colorways)
  const { error } = await client.rpc('record_cutting', {
    ...ids,
    cutter_id: values.cutter_id,
    cut_on: values.cut_on,
    main_fabric_id: fabric_id ?? '',
    short_code: fabric_short_code ?? '',
    usages,
    results: values.results.filter((cut) =>
      colors.some(({ colorway_id }) => colorway_id === cut.colorway_id),
    ),
    note: values.note,
    ...draft,
  })
  if (error) throw error
}

export async function listSizeChoices(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('sizes')
    .select('id, name')
    .eq('brand_id', brandId)
    .is('archived_at', null)
    .order('sort_order')
    .order('name')
  if (error) throw error
  return data
}
