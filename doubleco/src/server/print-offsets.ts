import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { type Enums, find, read, run } from './database'

export const papers = ['sewing_card', 'work_order_card', 'thp'] as const
export type Paper = (typeof papers)[number]

const papersInMaryam: Record<Paper, Enums['printed_paper']> = {
  sewing_card: 'sewing_card',
  work_order_card: 'work_order_card',
  thp: 'production_receipt',
}

export async function readOffsets(paper: Paper) {
  const offset = await find(
    supabase
      .from('print_offsets')
      .select('top_mm, left_mm')
      .eq('brand_id', await brandId())
      .eq('paper', papersInMaryam[paper])
      .maybeSingle(),
  )
  return { top: Number(offset?.top_mm ?? 0), left: Number(offset?.left_mm ?? 0) }
}

export async function listOffsets() {
  const offsets = await read(
    supabase
      .from('print_offsets')
      .select('paper, top_mm, left_mm')
      .eq('brand_id', await brandId()),
  )
  return papers.map((paper) => {
    const offset = offsets.find((saved) => saved.paper === papersInMaryam[paper])
    return {
      documentType: paper,
      top: Number(offset?.top_mm ?? 0),
      left: Number(offset?.left_mm ?? 0),
    }
  })
}

export async function saveOffset(paper: Paper, top: number, left: number) {
  await run(
    supabase.rpc('save_print_offset', {
      brand_id: await brandId(),
      paper: papersInMaryam[paper],
      top_mm: top,
      left_mm: left,
    }),
  )
}
