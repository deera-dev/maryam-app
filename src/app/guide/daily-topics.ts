import type { StaffBrand, StaffRole } from '@/shared/current-staff'
import type { TopicId } from './sections'

export type GuideRole = StaffRole | 'owner'

const mostTopics = 5

export const dailyTopics: Record<GuideRole, TopicId[]> = {
  owner: ['home', 'approveStaff', 'deductions', 'dailySummary', 'profit'],
  admin: ['home', 'production', 'useSupply', 'deliveryDifferences', 'staffAccess'],
  fabric_warehouse: [
    'receiveFabric',
    'fabricStock',
    'cutFabrics',
    'recordCutting',
    'newFabric',
  ],
  cutting: ['workOrders', 'recordCutting', 'fillSpreads', 'correctCutting'],
  sewing: ['makeCards', 'handIns', 'sewingFaults', 'payWages', 'cashAdvances'],
  finishing: ['finishingWork', 'finishingDefects', 'handOver', 'home'],
  cashier: ['sell', 'sellPieces', 'receiveDelivery', 'returns', 'closeDrawer'],
  distribution: [
    'receiveFinished',
    'shipGoods',
    'newOrder',
    'sendOrder',
    'orderPayments',
  ],
  finance: ['recordCash', 'payDebt', 'transfers', 'balances', 'reports'],
}

export function dailyTopicsOf({ is_owner, roles }: StaffBrand): TopicId[] {
  if (is_owner) return dailyTopics.owner
  const lists = roles.map((role) => dailyTopics[role])
  const inTurn = Array.from({ length: mostTopics }, (_, place) =>
    lists.flatMap((topics) => topics[place] ?? []),
  )
  return [...new Set(inTurn.flat())].slice(0, mostTopics)
}
