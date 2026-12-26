import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import { byCode } from './codes'
import { read } from './database'

export async function listTailors({ onlySampleMakers = false } = {}) {
  let request = supabase
    .from('workers')
    .select('id, code, name')
    .eq('brand_id', await brandId())
    .is('archived_at', null)
  request = onlySampleMakers
    ? request.eq('makes_samples', true)
    : request.eq('does_sewing', true)
  return (await read(request)).toSorted(byCode)
}

export async function listMakers() {
  const [tailors, workshops] = await Promise.all([
    listTailors(),
    read(
      supabase
        .from('sewing_workshops')
        .select('id, code, name')
        .eq('brand_id', await brandId())
        .is('archived_at', null),
    ),
  ])
  return {
    tailors,
    cmts: workshops.toSorted(byCode).map((workshop) => ({ ...workshop, isCmt: true })),
  }
}
