import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { type CuttingPreview, previewCutting } from './cutting-requests'
import type { CuttingInput, CuttingOutput } from './cutting-rules'
import { isCounted, readUsedFabrics, toUsages } from './used-fabrics'

export type CuttingForm = UseFormReturn<CuttingInput, unknown, CuttingOutput>

const nothing: CuttingPreview = {
  fabric_id: null,
  fabric_short_code: null,
  code: null,
  colorways: [],
}

export function useCuttingPreview({ watch }: CuttingForm, modelId?: string) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const typedCode = watch('short_code').trim()
  const cut = {
    usages: toUsages(readUsedFabrics(watch('fabrics')), true),
    cutter_id: watch('cutter_id'),
    main_fabric_id: watch('main_fabric_id'),
    short_code: typedCode.length === 3 ? typedCode : '',
    ...(modelId ? { product_model_id: modelId } : {}),
  }
  const preview = useQuery({
    queryKey: ['purchases', 'cutting-preview', brand.id, cut],
    queryFn: () => previewCutting(client, brand.id, cut),
    enabled: cut.usages.length > 0 && isCounted(cut.usages),
    placeholderData: keepPreviousData,
  })
  return (cut.usages.length > 0 && preview.data) || nothing
}
