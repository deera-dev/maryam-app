import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { brandId } from './brand'
import type { Card } from './cards'
import { read, run } from './database'
import { Rejection } from './rejection'

const outcome = z.enum(['passed', 'repair', 'rejected'])
const inspectionSchema = z.object({
  items: z.array(z.object({ id: z.string(), remaining: z.number() })),
  rounds: z.array(
    z.object({
      id: z.string(),
      round: z.number(),
      inspected_on: z.string(),
      note: z.string().nullable(),
      lines: z.array(
        z.object({ outcome, reason: z.string().nullable(), quantity: z.number() }),
      ),
      deduction: z
        .object({
          amount: z.number(),
          decision: z.enum(['pending', 'deduct', 'waive']),
        })
        .nullable(),
    }),
  ),
})

async function readInspection(cardId: string) {
  const found = await read(
    supabase.rpc('get_card_inspection', { sewing_card_id: cardId }).single(),
  )
  return inspectionSchema.parse(found)
}

export async function showInspections(cardId: string) {
  const { rounds } = await readInspection(cardId)
  return rounds.map((round) => {
    const count = (wanted: z.infer<typeof outcome>) =>
      round.lines
        .filter((line) => line.outcome === wanted)
        .reduce((sum, line) => sum + line.quantity, 0)
    return {
      id: round.id,
      round: round.round,
      inspectedOn: round.inspected_on,
      ok: count('passed'),
      repairable: count('repair'),
      defective: count('rejected'),
      notes: round.note,
      deductionAmount: round.deduction?.amount ?? null,
      deductionDecision: round.deduction?.decision ?? null,
    }
  })
}

type Share = { sewing_card_item_id: string; outcome: string; quantity: number }

export function shareOut(
  items: { id: string; remaining: number }[],
  wanted: { outcome: z.infer<typeof outcome>; quantity: number }[],
): Share[] {
  const left = items.map((item) => ({ ...item }))
  const shares: Share[] = []
  for (const { outcome: result, quantity } of wanted) {
    let open = quantity
    for (const item of left) {
      const taken = Math.min(open, item.remaining)
      if (taken === 0) continue
      shares.push({ sewing_card_item_id: item.id, outcome: result, quantity: taken })
      item.remaining -= taken
      open -= taken
    }
    if (open > 0) throw new Rejection('INSPECTION_EXCEEDS_QUANTITY')
  }
  return shares
}

type Inspected = {
  ok: number
  repairable: number
  defective: number
  rejectReasonId?: string | null | undefined
  notes: string | null
  inspectedOn: string
}

export async function inspectCard(card: Card, input: Inspected) {
  const isFaulty = input.repairable + input.defective > 0
  if (isFaulty && !input.rejectReasonId) throw new Rejection('REJECT_REASON_REQUIRED')
  const { items } = await readInspection(card.id)
  const shares = shareOut(items, [
    { outcome: 'passed', quantity: input.ok },
    { outcome: 'repair', quantity: input.repairable },
    { outcome: 'rejected', quantity: input.defective },
  ])
  await run(
    supabase.rpc('record_inspection', {
      sewing_card_id: card.id,
      inspected_on: input.inspectedOn,
      items: shares.map((share) =>
        share.outcome === 'passed'
          ? share
          : { ...share, reject_reason_id: input.rejectReasonId ?? null },
      ),
      ...(input.notes ? { note: input.notes } : {}),
    }),
  )
}

export async function voidLastInspection(cardId: string, reason: string) {
  const last = (await readInspection(cardId)).rounds.at(-1)
  if (!last) throw new Rejection('INSPECTION_NOT_FOUND')
  await run(supabase.rpc('void_inspection', { inspection_id: last.id, reason }))
}

export async function listRejectReasons() {
  return read(
    supabase
      .from('reject_reasons')
      .select('id, name, is_sewing_fault')
      .eq('brand_id', await brandId())
      .is('archived_at', null)
      .order('name'),
  )
}
