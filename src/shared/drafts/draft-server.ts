import type { Json } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

export type FormName =
  | 'brand_settings'
  | 'daily_summary'
  | 'problem_report'
  | 'location'
  | 'size'
  | 'profile'
  | 'supplier'
  | 'cash_account'
  | 'fabric_type'
  | 'color'
  | 'supply_type'
  | 'addition_kind'
  | 'deduction_kind'
  | 'fabric'
  | 'fabric_purchase'
  | 'supply'
  | 'supply_purchase'
  | 'cutter'
  | 'worker'
  | 'worker_sheet'
  | 'sewing_workshop'
  | 'wage_rates'
  | 'workshop_rates'
  | 'sewing_cards'
  | 'sewing_hand_in'
  | 'many_sewing_cards'
  | 'model_wage'
  | 'reject_reason'
  | 'cash_advance'
  | 'pay_adjustment'
  | 'salary_components'
  | 'salary_adjustment'
  | 'staff_cash_advance'
  | 'cutting'
  | 'work_order'
  | 'ordered_cutting'
  | 'cutting_correction'
  | 'supply_usage'
  | 'past_model'
  | 'opening_stock'
  | 'stock_count'
  | 'counted_model'
  | 'finish_stock_count'
  | 'delivery_note'
  | 'receive_delivery'
  | 'finishing_task'
  | 'finishing_rates'
  | 'cutting_rates'
  | 'cutting_spreads'
  | 'finishing_model_rates'
  | 'finishing_work'
  | 'finishing_defects'
  | 'finishing_batch'
  | 'receive_finishing'
  | 'product_prices'
  | 'product_minimums'
  | 'product_costs'
  | 'fixed_costs'
  | 'standard_costs'
  | 'price_list'
  | 'cost_sheet'
  | 'sales_order'
  | 'order_return'
  | 'reseller'
  | 'customer'
  | 'cash_category'
  | 'cash_entry'
  | 'cash_transfer'
  | 'payable_payment'
  | 'opening_payables'
  | 'cut_fabrics'
  | 'fabric_opening'
  | 'supply_opening'
  | 'fabric_opening_prices'
  | 'supply_opening_prices'
  | 'purchase_correction'
  | 'opening_balances'
  | 'sale'
  | 'sales_return'
  | 'cash_closing'
  | 'store_accounts'
export type DraftContent = Record<string, string>
export type DraftTarget = {
  brandId: string
  formName: FormName
  recordId: string | null
}
export type DraftMode = 'edit' | 'watch' | 'take_over'
export type DraftOutcome = 'saved' | 'taken' | 'gone' | 'discarded'

export type OpenedDraft = {
  id: string
  content: DraftContent
  original: DraftContent | null
  updatedAt: string
  lastEditedBy: string
  editingBy: string | null
  isOwnSession: boolean
  canEdit: boolean
}

function toContent(value: Json | null): DraftContent {
  const entries = Object.entries(value && typeof value === 'object' ? value : {})
  return Object.fromEntries(entries.map(([key, field]) => [key, String(field ?? '')]))
}

export function connectDraft(client: AppClient, target: DraftTarget, editingKey: string) {
  async function outcomeOf(
    request: PromiseLike<{ data: string | null; error: unknown }>,
  ): Promise<DraftOutcome> {
    const { data, error } = await request
    if (error) throw error
    return data as DraftOutcome
  }
  const record = target.recordId ? { record_id: target.recordId } : {}

  return {
    async open(mode: DraftMode, draftId?: string): Promise<OpenedDraft | null> {
      const { data, error } = await client
        .rpc('open_draft', {
          brand_id: target.brandId,
          form_name: target.formName,
          editing_key: editingKey,
          mode,
          ...record,
          ...(draftId ? { draft_id: draftId } : {}),
        })
        .maybeSingle()
      if (error) throw error
      if (!data) return null
      return {
        id: data.id,
        content: toContent(data.content),
        original: data.original ? toContent(data.original) : null,
        updatedAt: data.updated_at,
        lastEditedBy: data.last_edited_by_name,
        editingBy: data.editing_by_name,
        isOwnSession: data.is_own_session,
        canEdit: data.can_edit,
      }
    },
    start: (draftId: string, content: DraftContent, original: DraftContent) =>
      outcomeOf(
        client.rpc('start_draft', {
          draft_id: draftId,
          brand_id: target.brandId,
          form_name: target.formName,
          editing_key: editingKey,
          content,
          original,
          ...record,
        }),
      ),
    save: (draftId: string, content?: DraftContent) =>
      outcomeOf(
        client.rpc('save_draft', {
          draft_id: draftId,
          editing_key: editingKey,
          ...(content ? { content } : {}),
        }),
      ),
    leave: (draftId: string, content?: DraftContent) =>
      outcomeOf(
        client.rpc('leave_draft', {
          draft_id: draftId,
          editing_key: editingKey,
          ...(content ? { content } : {}),
        }),
      ),
    discard: (draftId: string) =>
      outcomeOf(
        client.rpc('discard_draft', { draft_id: draftId, editing_key: editingKey }),
      ),
  }
}

export type DraftServer = ReturnType<typeof connectDraft>
