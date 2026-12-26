import type { LinkProps } from '@tanstack/react-router'
import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { SummaryLine } from './summary-requests'

const texts = messages.dailySummary

type PageLink = Pick<LinkProps, 'to' | 'params' | 'search'>
type LineName = SummaryLine['line']

const madeOn = (period: string) => ({ by: 'model', period })

const listOf: Record<LineName, (dates: string) => PageLink> = {
  sales: (dates) => ({ to: '/sales', search: { dates } }),
  sales_returns: (dates) => ({ to: '/sales/returns', search: { dates } }),
  sales_orders: (dates) => ({ to: '/orders', search: { dates } }),
  pieces_cut: (dates) => ({ to: '/reports/production', search: madeOn(dates) }),
  pieces_sewn: (dates) => ({ to: '/reports/production', search: madeOn(dates) }),
  pieces_finished: (dates) => ({ to: '/finishing/batches', search: { dates } }),
  money_in: (dates) => ({ to: '/finance', search: { dates } }),
  money_out: (dates) => ({ to: '/finance', search: { dates } }),
  wage_additions: () => ({ to: '/pay-adjustments' }),
  wage_deductions: () => ({ to: '/pay-adjustments' }),
  wage_voids: () => ({ to: '/pay-adjustments', search: { status: 'voided' } }),
  salary_additions: () => ({ to: '/salary-adjustments' }),
  salary_deductions: () => ({ to: '/salary-adjustments' }),
  salary_voids: () => ({ to: '/salary-adjustments', search: { status: 'voided' } }),
}

export function linePage(line: LineName, day: string) {
  return listOf[line](`${day}..${day}`)
}

export function writeAmounts({ quantity, amount }: SummaryLine) {
  const count = quantity === null ? '' : formatNumber(quantity)
  if (amount === null) return { amount: texts.pieces.replace('{amount}', count) }
  return {
    amount: formatRupiah(amount),
    ...(quantity === null ? {} : { unit: texts.times.replace('{amount}', count) }),
  }
}
