import { z } from 'zod'
import { supabase } from '@/shared/lib/supabase'
import { type Actions, category, defineAction, nothing, uuid } from './action'
import { brandId } from './brand'
import { listCashAccounts } from './cash-accounts'
import { find, run } from './database'
import { today } from './days'
import { listRejectReasons } from './inspections'
import { levelOf } from './levels'
import { showMasterData } from './master-lists'
import { getOrder } from './orders'
import { listOffsets, papers, saveOffset } from './print-offsets'
import { addWageRate, amountsOn, cancelRates, listRates, saveRates } from './wage-rates'

const isChanged = (kept: { archived_at: string | null } | null, isActive: boolean) =>
  (kept?.archived_at == null) !== isActive

export const masterDataActions: Actions = {
  overview: defineAction(nothing, showMasterData),
  save_product: defineAction(
    z.object({ id: uuid, category: category.nullable() }),
    async ({ id, category: chosen }) => {
      const order = await getOrder(id)
      await run(
        supabase.rpc('save_doubleco_wage', {
          order_id: id,
          ...(chosen ? { level: levelOf(chosen) } : {}),
          ...(order.own_wage === null ? {} : { own_wage: order.own_wage }),
        }),
      )
      return { id }
    },
  ),
  save_fabric: defineAction(
    z.object({
      id: uuid,
      name: z.string().trim().min(1).max(60),
      code: z.string().trim().max(3),
      isActive: z.boolean(),
    }),
    async ({ id, name, code, isActive }) => {
      await run(
        supabase
          .from('fabrics')
          .update({ name, short_code: code.toUpperCase() })
          .eq('id', id)
          .select('id')
          .single(),
        { '23505': 'FABRIC_CODE_TAKEN', PGRST116: 'FORBIDDEN' },
      )
      await run(
        supabase.rpc('set_fabric_archived', { fabric_id: id, archived: !isActive }),
      )
      return { id }
    },
  ),
  save_size: defineAction(
    z.object({
      id: uuid.nullable(),
      name: z.string().trim().min(1).max(30),
      isActive: z.boolean(),
    }),
    async ({ id: savedId, name, isActive }) => {
      const id = savedId ?? crypto.randomUUID()
      const kept = await find(
        supabase.from('sizes').select('archived_at').eq('id', id).maybeSingle(),
      )
      await run(
        supabase.rpc('save_size', { size_id: id, brand_id: await brandId(), name }),
      )
      if (isChanged(kept, isActive)) {
        await run(supabase.rpc('set_size_archived', { size_id: id, archived: !isActive }))
      }
      return { id }
    },
  ),
  order_sizes: defineAction(
    z.object({ ids: z.array(uuid).min(1).max(200) }),
    async ({ ids }) => {
      await run(supabase.rpc('order_sizes', { brand_id: await brandId(), size_ids: ids }))
      return { count: ids.length }
    },
  ),
  cash_accounts: defineAction(nothing, async () => ({
    accounts: await listCashAccounts(),
  })),
  save_cmt: defineAction(
    z.object({
      id: uuid.nullable(),
      code: z.string().trim().min(1).max(20),
      name: z.string().trim().min(1).max(60),
      rates: z.object({
        S: z.number().int().min(0),
        M: z.number().int().min(0),
        L: z.number().int().min(0),
      }),
      isActive: z.boolean(),
    }),
    async ({ id: savedId, code, name, rates, isActive }) => {
      const id = savedId ?? crypto.randomUUID()
      const kept = await find(
        supabase
          .from('sewing_workshops')
          .select('phone, note, archived_at')
          .eq('id', id)
          .maybeSingle(),
      )
      await run(
        supabase.rpc('save_sewing_workshop', {
          sewing_workshop_id: id,
          brand_id: await brandId(),
          code,
          name,
          phone: kept?.phone ?? '',
          note: kept?.note ?? '',
        }),
      )
      const own = (await listRates()).filter((rate) => rate.sewing_workshop_id === id)
      const before = amountsOn(own, today())
      if (before.S !== rates.S || before.M !== rates.M || before.L !== rates.L) {
        await saveRates(rates, today(), id)
      }
      if (isChanged(kept, isActive)) {
        await run(
          supabase.rpc('set_sewing_workshop_archived', {
            sewing_workshop_id: id,
            archived: !isActive,
          }),
        )
      }
      return { id }
    },
  ),
  add_wage_rate: addWageRate,
  remove: defineAction(
    z.object({ kind: z.literal('wage_rate'), id: uuid }),
    async ({ id }) => {
      await cancelRates(id)
      return { id }
    },
  ),
  reject_reasons: defineAction(nothing, async () => ({
    reasons: (await listRejectReasons()).map((reason) => ({
      id: reason.id,
      name: reason.name,
      isSewingFault: reason.is_sewing_fault,
    })),
  })),
  print_settings: defineAction(nothing, async () => ({ settings: await listOffsets() })),
  save_print_setting: defineAction(
    z.object({ documentType: z.enum(papers), top: z.number(), left: z.number() }),
    async ({ documentType, top, left }) => {
      await saveOffset(documentType, top, left)
      return { documentType }
    },
  ),
}
