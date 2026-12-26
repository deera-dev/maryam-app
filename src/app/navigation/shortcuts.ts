import type { StaffBrand, StaffRole } from '@/shared/current-staff'
import { mayOpen, type PageId } from './app-pages'

const roleShortcuts: Record<StaffRole, PageId[]> = {
  admin: ['products', 'staff', 'buySupply', 'useSupply', 'supplies'],
  fabric_warehouse: [
    'receiveFabric',
    'recordCutting',
    'workOrders',
    'fabrics',
    'fabricLots',
    'suppliers',
    'products',
  ],
  cutting: ['recordCutting', 'workOrders', 'products', 'fabrics'],
  sewing: [
    'handToTailor',
    'receiveSewing',
    'sewingCards',
    'payWages',
    'cashAdvances',
    'workers',
  ],
  finishing: ['recordFinishingWork', 'handOverGoods', 'finishing', 'finishingWorkers'],
  cashier: ['sell', 'sales', 'closeDrawer', 'deliveries', 'products', 'stockCounts'],
  distribution: [
    'newOrder',
    'orders',
    'shipGoods',
    'deliveries',
    'finishingBatches',
    'products',
    'stockCounts',
  ],
  finance: [
    'cash',
    'recordCash',
    'debts',
    'salaries',
    'cashBalances',
    'orders',
    'fabricLots',
    'supplyPurchases',
    'suppliers',
    'salesReport',
  ],
}

const ownerShortcuts: PageId[] = [
  'products',
  'sales',
  'profitReport',
  'cash',
  'payWages',
  'orders',
  'deliveries',
  'staff',
]

export function homeShortcuts(brand: StaffBrand) {
  const wanted = [
    ...(brand.is_owner ? ownerShortcuts : []),
    ...brand.roles.flatMap((role) => roleShortcuts[role]),
  ]
  return [...new Set(wanted)].filter((page) => mayOpen(brand, page))
}
