import type { LinkProps } from '@tanstack/react-router'
import type { FormName } from '@/shared/drafts/draft-server'

export type DraftLink = Pick<LinkProps, 'to' | 'params' | 'search'>
type DraftLinks = Partial<
  Record<FormName, (id: string, recordId: string | null) => DraftLink>
>

const pricesLink = (purchaseId: string | null): DraftLink => ({
  to: '/purchases/$purchaseId/prices',
  params: { purchaseId: purchaseId ?? '' },
})

export const moneyDraftLinks = {
  cash_entry: (id) => ({ to: '/finance/entries/new', search: { draft: id } }),
  cash_transfer: (id) => ({ to: '/finance/transfers/new', search: { draft: id } }),
  opening_balances: (id) => ({ to: '/finance/opening', search: { draft: id } }),
  opening_payables: (id) => ({ to: '/finance/debts/opening', search: { draft: id } }),
  fabric_opening: (id) => ({ to: '/fabrics/openings/new', search: { draft: id } }),
  supply_opening: (id) => ({ to: '/supplies/openings/new', search: { draft: id } }),
  fabric_opening_prices: (_, purchaseId) => pricesLink(purchaseId),
  supply_opening_prices: (_, purchaseId) => pricesLink(purchaseId),
  purchase_correction: (_, purchaseId) => ({
    to: '/purchases/$purchaseId/correct',
    params: { purchaseId: purchaseId ?? '' },
  }),
  payable_payment: (id) => ({ to: '/finance/debts/pay', search: { draft: id } }),
  cash_category: (id, categoryId) =>
    categoryId
      ? { to: '/finance/categories/$categoryId', params: { categoryId } }
      : { to: '/finance/categories/new', search: { draft: id } },
} satisfies DraftLinks
