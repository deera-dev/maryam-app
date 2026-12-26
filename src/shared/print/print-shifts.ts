import { useQuery } from '@tanstack/react-query'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { Paper, ShiftedPaper } from './paper'

export type Shift = { top: number; left: number }

export const noShift: Shift = { top: 0, left: 0 }

export function usePrintShifts() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['print_offsets', brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .from('print_offsets')
        .select('paper, top_mm, left_mm')
        .eq('brand_id', brand.id)
      if (error) throw error
      return data
    },
  })
}

type SavedShifts = ReturnType<typeof usePrintShifts>['data']

export function shiftOf(shifts: SavedShifts, { use }: Paper): Shift {
  const saved = shifts?.find(({ paper }) => paper === use)
  return saved ? { top: Number(saved.top_mm), left: Number(saved.left_mm) } : noShift
}

export async function savePrintShift(
  client: AppClient,
  brandId: string,
  paper: ShiftedPaper,
  { top, left }: Shift,
) {
  const { error } = await client.rpc('save_print_offset', {
    brand_id: brandId,
    paper,
    top_mm: top,
    left_mm: left,
  })
  if (error) throw error
}
