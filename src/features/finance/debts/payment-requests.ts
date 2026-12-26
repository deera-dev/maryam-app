import { type QueryClient, useQuery } from '@tanstack/react-query'
import { z } from 'zod'
import type { Database } from '@/lib/database.types'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { listDebts } from '@/shared/debts/debt-requests'
import type { DraftKey } from '@/shared/drafts/draft-form'

type Functions = Database['public']['Functions']

export function useDebtTotals() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['cash', 'debt-totals', brand.id],
    queryFn: async () => {
      const { data, error } = await client
        .rpc('get_payable_totals', { brand_id: brand.id })
        .single()
      if (error) throw error
      return data
    },
  })
}

export function useOwedSuppliers() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery({
    queryKey: ['suppliers', 'owed', brand.id],
    queryFn: async () => {
      const { data, error } = await client.rpc('list_suppliers', {
        brand_id: brand.id,
        only_with_debt: true,
        only_statuses: ['in_use', 'archived'],
        page_size: 100,
      })
      if (error) throw error
      return data
    },
  })
}

function openDebts(client: AppClient, brandId: string, supplierId: string) {
  return {
    queryKey: ['suppliers', 'open-debts', brandId, supplierId],
    queryFn: () =>
      supplierId
        ? listDebts(client, brandId, {
            search: '',
            sort: 'due',
            chosen: { suppliers: [supplierId] },
            after_id: undefined,
            page_size: 100,
          })
        : [],
  }
}

export function useOpenDebts(supplierId: string) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  return useQuery(openDebts(client, brand.id, supplierId))
}

export function loadOpenDebts(
  client: AppClient,
  queryClient: QueryClient,
  brandId: string,
  supplierId: string,
) {
  return queryClient.fetchQuery(openDebts(client, brandId, supplierId))
}

type PaymentValues = {
  supplier_id: string
  cash_account_id: string
  paid_on: string
  note: string
  items: { payable_id: string; amount: number }[]
}

export async function recordPayment(
  client: AppClient,
  brandId: string,
  values: PaymentValues,
  draft: DraftKey,
) {
  const { error } = await client.rpc('record_payable_payment', {
    brand_id: brandId,
    ...values,
    ...draft,
  })
  if (error) throw error
}

const itemRules = z.array(
  z.object({
    id: z.string(),
    document_number: z.string(),
    purchase_id: z.string().nullable(),
    amount: z.number(),
    remaining: z.number(),
  }),
)

type PaymentRow = Functions['get_payable_payment']['Returns'][number]
type EmptyColumn =
  | 'note'
  | 'created_by_name'
  | 'voided_at'
  | 'voided_by_name'
  | 'void_reason'
  | 'own_void_until'
export type DebtPayment = Omit<PaymentRow, EmptyColumn | 'items'> & {
  [Column in EmptyColumn]: PaymentRow[Column] | null
} & { items: z.infer<typeof itemRules> }

export async function getPayment(
  client: AppClient,
  paymentId: string,
): Promise<DebtPayment | null> {
  const { data, error } = await client.rpc('get_payable_payment', {
    payable_payment_id: paymentId,
  })
  if (error) throw error
  const [payment] = data
  return payment ? { ...payment, items: itemRules.parse(payment.items) } : null
}

export async function voidPayment(client: AppClient, paymentId: string, reason: string) {
  const { error } = await client.rpc('void_payable_payment', {
    payable_payment_id: paymentId,
    reason,
  })
  if (error) throw error
}
