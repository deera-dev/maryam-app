import { z } from 'zod'
import type { AppClient } from '@/lib/supabase'
import { createDirectory } from '@/shared/entry-table/directory'
import { type ModelChoice, modelChoice } from '@/shared/product-models/model-choices'

const named = z.object({ id: z.string(), name: z.string() })
const sheetRules = z.object({
  sizes: z.array(named),
  colors: z.array(named),
  cutters: z.array(z.object({ id: z.string(), initials: z.string() })),
  fabrics: z.array(z.object({ id: z.string(), short_code: z.string() })),
  models: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      period_label: z.string().nullable(),
      fabric_name: z.string(),
      is_cut: z.boolean(),
      opened_location_ids: z.array(z.string()),
      colorways: z.array(
        named.extend({ plain_name: z.string(), size_ids: z.array(z.string()) }),
      ),
    }),
  ),
})

type Sheet = z.infer<typeof sheetRules>

export async function getOpeningSheet(client: AppClient, brandId: string) {
  const { data, error } = await client.rpc('get_opening_sheet', { brand_id: brandId })
  if (error) throw error
  return sheetRules.parse(data)
}

function listColorways(colorways: Sheet['models'][number]['colorways']) {
  return createDirectory(
    colorways.map(({ id, name, plain_name, size_ids }) => ({
      id,
      label: name,
      names: [plain_name, name.split(' · ')[0] ?? ''],
      sizeIds: size_ids,
    })),
  )
}

export type StockedModel = ModelChoice & {
  isCut: boolean
  openedAt: string[]
  colorways: ReturnType<typeof listColorways>
}

export function buildOpeningDirectory({ models, colors, ...sheet }: Sheet) {
  return {
    ...sheet,
    models: createDirectory(
      models.map(
        (model): StockedModel => ({
          ...modelChoice(model),
          isCut: model.is_cut,
          openedAt: model.opened_location_ids,
          colorways: listColorways(model.colorways),
        }),
      ),
    ),
    colors: createDirectory(colors.map(({ id, name }) => ({ id, label: name }))),
  }
}

export type OpeningDirectory = ReturnType<typeof buildOpeningDirectory>
