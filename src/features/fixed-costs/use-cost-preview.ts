import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { Directory } from '@/shared/entry-table/directory'
import { useSettled } from '@/shared/use-settled'
import { previewFixedCosts } from './fixed-cost-requests'
import { readFixedCosts } from './fixed-cost-rows'
import type { FixedCostInput } from './fixed-cost-rules'

export function useCostPreview(typed: FixedCostInput, places: Directory) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const sheet = useSettled(
    JSON.stringify({
      starts_on: typed.starts_on,
      rounding_step: Number(typed.rounding),
      lines: readFixedCosts(typed.rows, places).lines,
    }),
  )
  const read: Parameters<typeof previewFixedCosts>[2] = JSON.parse(sheet)
  const preview = useQuery({
    queryKey: ['fixed_costs', 'preview', brand.id, sheet],
    queryFn: () => previewFixedCosts(client, brand.id, read),
    enabled: read.lines.length > 0 && read.starts_on !== '',
    placeholderData: keepPreviousData,
  })
  return { lines: read.lines, result: read.lines.length > 0 ? preview.data : undefined }
}
