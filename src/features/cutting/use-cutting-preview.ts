import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { type CuttingPreview, previewCutting } from './cutting-requests'
import { type CuttingInput, type CuttingOutput, filledPieces } from './cutting-rules'
import { countCut } from './fabric-share'
import { isCounted, toUsages } from './fabric-usages'
import { readUsedFabrics } from './used-fabrics'

export type CuttingForm = UseFormReturn<CuttingInput, unknown, CuttingOutput>

const nothing: CuttingPreview = {
  fabric_id: null,
  fabric_short_code: null,
  code: null,
  colorways: [],
}

export type KnownCut = {
  modelId?: string
  sizeIds?: string[]
  colorwayIds?: string[]
  hasFabric?: boolean
}

export function useCuttingPreview({ watch }: CuttingForm, known: KnownCut | undefined) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const typedCode = watch('short_code').trim()
  const fabrics = readUsedFabrics(watch('fabrics'))
  const cut = countCut({
    fabrics,
    mainFabricId: watch('main_fabric_id'),
    results: filledPieces(watch('results')),
    isUncolored: known?.colorwayIds !== undefined,
  })
  const asked = {
    usages: toUsages(fabrics, { cut, keepsChoosing: true }),
    cutter_id: watch('cutter_id'),
    main_fabric_id: cut.mainFabricId,
    short_code: typedCode.length === 3 ? typedCode : '',
    ...(known?.modelId ? { product_model_id: known.modelId } : {}),
  }
  const preview = useQuery({
    queryKey: ['purchases', 'cutting-preview', brand.id, asked],
    queryFn: () => previewCutting(client, brand.id, asked),
    enabled: asked.usages.length > 0 && isCounted(asked.usages),
    placeholderData: keepPreviousData,
  })
  return { preview: (asked.usages.length > 0 && preview.data) || nothing, cut }
}
