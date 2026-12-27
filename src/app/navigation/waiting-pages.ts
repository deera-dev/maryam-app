import type { LinkProps } from '@tanstack/react-router'
import type { Database } from '@/lib/database.types'
import { appPages, type PageId } from './app-pages'

export type WaitingKind = Database['public']['Enums']['waiting_kind']

type WaitingPage = { page: PageId; status?: string } | Pick<LinkProps, 'to'>

export const waitingPages: Record<WaitingKind, WaitingPage> = {
  staff_approval: { page: 'staff', status: 'pending' },
  password_request: { page: 'passwordRequests' },
  deduction: { page: 'deductions' },
  unpaid_wage: { page: 'payWages' },
  unpaid_salary: { page: 'salaries', status: 'unpaid' },
  unclosed_drawer: { page: 'closeDrawer' },
  cash_difference: { page: 'cashClosings', status: 'unchecked' },
  due_payable: { page: 'debts', status: 'due_soon' },
  problem_report: { page: 'problemReports', status: 'new' },
  stock_count: { page: 'stockCounts', status: 'open' },
  incoming_delivery: { page: 'deliveries', status: 'sent' },
  delivery_difference: { page: 'deliveries', status: 'difference' },
  finishing_goods: { page: 'finishingBatches', status: 'sent' },
  finishing_work: { page: 'finishing', status: 'at_finishing' },
  uncarded_cut: { to: '/sewing/cards/new' },
  uncut_work_order: { page: 'workOrders', status: 'uncut' },
  unfilled_cut: { page: 'cutFabrics' },
  unsent_order: { page: 'orders', status: 'new,packed' },
  over_limit_order: { page: 'orders', status: 'new,packed' },
  low_goods: { page: 'products', status: 'low' },
  low_supplies: { page: 'supplies', status: 'low,used_up' },
  late_sewing: { page: 'sewingCards', status: 'late' },
  uninspected_cards: { page: 'receiveSewing' },
}

const onlyOnePages: Partial<Record<WaitingKind, LinkProps['to']>> = {
  incoming_delivery: '/deliveries/waiting',
  finishing_goods: '/finishing/batches/waiting',
}

export function linkTo(
  kind: WaitingKind,
  amount: number,
): Pick<LinkProps, 'to' | 'search'> {
  const onlyOne = onlyOnePages[kind]
  if (onlyOne && amount === 1) return { to: onlyOne }
  const waiting = waitingPages[kind]
  if (!('page' in waiting)) return waiting
  const { page, status } = waiting
  return {
    to: appPages[page].to,
    ...(status ? { search: { status } as LinkProps['search'] } : {}),
  }
}

const decisions: WaitingKind[] = [
  'staff_approval',
  'password_request',
  'deduction',
  'cash_difference',
  'delivery_difference',
  'over_limit_order',
  'due_payable',
  'unpaid_wage',
  'unpaid_salary',
  'problem_report',
]

export function isDecision({ kind }: { kind: WaitingKind }) {
  return decisions.includes(kind)
}
