import type { LinkProps } from '@tanstack/react-router'
import type { AppClient } from '@/lib/supabase'
import type { FormName } from '@/shared/drafts/draft-server'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { messages } from '@/shared/messages'
import type { NameList } from '@/shared/records/name-lists'

export type DraftRow = {
  id: string
  title: string
  link: Pick<LinkProps, 'to' | 'params' | 'search'>
  lastEditedBy: string
  editingBy: string | null
  isOwn: boolean
  formName: string
  updatedAt: string
}
type DraftSort = keyof typeof messages.drafts.sorts

function nameLink(list: NameList, id: string, nameId: string | null): DraftRow['link'] {
  return nameId
    ? { to: '/settings/names/$list/$nameId', params: { list, nameId } }
    : { to: '/settings/names/$list/new', params: { list }, search: { draft: id } }
}

const forms: Record<FormName, (id: string, recordId: string | null) => DraftRow['link']> =
  {
    brand_settings: () => ({ to: '/settings/brand' }),
    profile: () => ({ to: '/account/profile' }),
    location: (id, locationId) =>
      locationId
        ? { to: '/settings/locations/$locationId', params: { locationId } }
        : { to: '/settings/locations/new', search: { draft: id } },
    size: (id, sizeId) =>
      sizeId
        ? { to: '/settings/sizes/$sizeId', params: { sizeId } }
        : { to: '/settings/sizes/new', search: { draft: id } },
    supplier: (id, supplierId) =>
      supplierId
        ? { to: '/suppliers/$supplierId', params: { supplierId } }
        : { to: '/suppliers/new', search: { draft: id } },
    fabric_type: (id, nameId) => nameLink('fabric_types', id, nameId),
    color: (id, nameId) => nameLink('colors', id, nameId),
    supply_type: (id, nameId) => nameLink('supply_types', id, nameId),
    fabric: (id, fabricId) =>
      fabricId
        ? { to: '/fabrics/$fabricId', params: { fabricId } }
        : { to: '/fabrics/new', search: { draft: id } },
    fabric_purchase: (id) => ({ to: '/fabrics/receive', search: { draft: id } }),
    supply: (id, supplyId) =>
      supplyId
        ? { to: '/supplies/$supplyId', params: { supplyId } }
        : { to: '/supplies/new', search: { draft: id } },
    supply_purchase: (id) => ({ to: '/supplies/buy', search: { draft: id } }),
    supply_usage: (id) => ({ to: '/supplies/use', search: { draft: id } }),
    past_model: (id) => ({ to: '/stock/past-models/new', search: { draft: id } }),
    opening_stock: (id) => ({ to: '/stock/openings/new', search: { draft: id } }),
    stock_count: (id) => ({ to: '/stock/counts/new', search: { draft: id } }),
    counted_model: (id) => ({ to: '/stock/counts/models/new', search: { draft: id } }),
    finish_stock_count: (_, countId) => ({
      to: '/stock/counts/$countId/finish',
      params: { countId: countId ?? '' },
    }),
    delivery_note: (id) => ({ to: '/deliveries/new', search: { draft: id } }),
    sales_order: (id, orderId) =>
      orderId
        ? { to: '/orders/$orderId/edit', params: { orderId } }
        : { to: '/orders/new', search: { draft: id } },
    reseller: (id, resellerId) =>
      resellerId
        ? { to: '/resellers/$resellerId', params: { resellerId } }
        : { to: '/resellers/new', search: { draft: id } },
    receive_delivery: (_, deliveryId) => ({
      to: '/deliveries/$deliveryId/receive',
      params: { deliveryId: deliveryId ?? '' },
    }),
    finishing_task: (id, taskId) =>
      taskId
        ? { to: '/settings/finishing-tasks/$taskId', params: { taskId } }
        : { to: '/settings/finishing-tasks/new', search: { draft: id } },
    finishing_rates: () => ({ to: '/settings/finishing-rates' }),
    finishing_model_rates: () => ({ to: '/settings/finishing-rates' }),
    finishing_batch: (id) => ({ to: '/finishing/batches/new', search: { draft: id } }),
    receive_finishing: (_, batchId) => ({
      to: '/finishing/batches/$batchId/receive',
      params: { batchId: batchId ?? '' },
    }),
    cutting: (id) => ({ to: '/cutting', search: { draft: id } }),
    work_order: (id, orderId) =>
      orderId
        ? { to: '/cutting/orders/$orderId/edit', params: { orderId } }
        : { to: '/cutting/orders/new', search: { draft: id } },
    ordered_cutting: (_, orderId) => ({
      to: '/cutting/orders/$orderId/cut',
      params: { orderId: orderId ?? '' },
    }),
    cutting_correction: (_, modelId) => ({
      to: '/products/$modelId/correct',
      params: { modelId: modelId ?? '' },
    }),
    cutter: (id, cutterId) =>
      cutterId
        ? { to: '/settings/cutters/$cutterId', params: { cutterId } }
        : { to: '/settings/cutters/new', search: { draft: id } },
    worker: (id, workerId) =>
      workerId
        ? { to: '/workers/$workerId', params: { workerId } }
        : { to: '/workers/new', search: { draft: id } },
    sewing_workshop: (id, workshopId) =>
      workshopId
        ? { to: '/settings/workshops/$workshopId', params: { workshopId } }
        : { to: '/settings/workshops/new', search: { draft: id } },
    wage_rates: () => ({ to: '/settings/wage-rates' }),
    workshop_rates: (_, workshopId) => ({
      to: '/settings/workshops/$workshopId',
      params: { workshopId: workshopId ?? '' },
    }),
    cash_advance: (id) => ({ to: '/cash-advances/new', search: { draft: id } }),
    pay_adjustment: (id) => ({ to: '/pay-adjustments/new', search: { draft: id } }),
    salary_components: (_, staffId) => ({
      to: '/salaries/staff/$staffId/parts',
      params: { staffId: staffId ?? '' },
    }),
    salary_adjustment: (id) => ({
      to: '/salary-adjustments/new',
      search: { draft: id },
    }),
    staff_cash_advance: (id) => ({ to: '/staff-advances/new', search: { draft: id } }),
    sewing_cards: (_, modelId) => ({
      to: '/sewing/$modelId/new',
      params: { modelId: modelId ?? '' },
    }),
    model_wage: (_, modelId) => ({
      to: '/sewing/$modelId',
      params: { modelId: modelId ?? '' },
    }),
    product_prices: (_, modelId) => ({
      to: '/products/$modelId/prices',
      params: { modelId: modelId ?? '' },
    }),
    price_list: (id) => ({ to: '/products/prices', search: { draft: id } }),
    reject_reason: (id, reasonId) =>
      reasonId
        ? { to: '/settings/reject-reasons/$reasonId', params: { reasonId } }
        : { to: '/settings/reject-reasons/new', search: { draft: id } },
    cash_account: (id, cashAccountId) =>
      cashAccountId
        ? { to: '/settings/cash-accounts/$cashAccountId', params: { cashAccountId } }
        : { to: '/settings/cash-accounts/new', search: { draft: id } },
    cash_entry: (id) => ({ to: '/finance/entries/new', search: { draft: id } }),
    cash_transfer: (id) => ({ to: '/finance/transfers/new', search: { draft: id } }),
    opening_balances: (id) => ({ to: '/finance/opening', search: { draft: id } }),
    payable_payment: (id) => ({ to: '/finance/debts/pay', search: { draft: id } }),
    cash_category: (id, categoryId) =>
      categoryId
        ? { to: '/finance/categories/$categoryId', params: { categoryId } }
        : { to: '/finance/categories/new', search: { draft: id } },
  }

function isFormName(name: string): name is FormName {
  return name in forms
}

async function loadDrafts(client: AppClient, brandId: string): Promise<DraftRow[]> {
  const { data, error } = await client.rpc('list_drafts', { brand_id: brandId })
  if (error) throw error
  return data.flatMap((draft) => {
    const { id, form_name, record_id } = draft
    if (!isFormName(form_name)) return []
    const form = messages.drafts.forms[form_name]
    return {
      id,
      title: record_id ? form : messages.drafts.newRecord.replace('{form}', form),
      link: forms[form_name](id, record_id),
      lastEditedBy: draft.last_edited_by_name,
      editingBy: draft.editing_by_name,
      isOwn: draft.is_own,
      formName: form_name,
      updatedAt: draft.updated_at,
    }
  })
}

export async function listDrafts(
  client: AppClient,
  brandId: string,
  page: ListPage<DraftSort, 'forms' | 'owners'>,
) {
  const { search, sort, chosen, after_id, page_size } = page
  const words = search.toLowerCase()
  const found = (await loadDrafts(client, brandId)).filter(
    ({ title, lastEditedBy, isOwn, formName }) =>
      `${title} ${lastEditedBy}`.toLowerCase().includes(words) &&
      (chosen.forms.length === 0 || chosen.forms.includes(formName)) &&
      (chosen.owners.length === 0 || chosen.owners.includes(isOwn ? 'mine' : 'others')),
  )
  if (sort === 'oldest') found.reverse()
  const start = after_id ? found.findIndex(({ id }) => id === after_id) + 1 : 0
  return found.slice(start, start + page_size)
}
