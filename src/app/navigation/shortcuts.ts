import type { StaffBrand, StaffRole } from '@/shared/current-staff'
import { mayOpen, type PageId } from './app-pages'

const roleShortcuts: Record<StaffRole, PageId[]> = {
  admin: ['staff', 'productModels', 'buySupply', 'useSupply', 'supplies'],
  fabric_warehouse: [
    'receiveFabric',
    'recordCutting',
    'fabrics',
    'fabricLots',
    'suppliers',
    'productModels',
  ],
  cutting: ['recordCutting', 'productModels', 'fabrics'],
  sewing: [
    'handToTailor',
    'receiveSewing',
    'sewingCards',
    'payWages',
    'cashAdvances',
    'workers',
  ],
  finishing: ['stock', 'deliveries'],
  cashier: ['deliveries', 'stock', 'stockCounts'],
  distribution: ['shipGoods', 'deliveries', 'stock', 'stockCounts'],
  finance: ['fabricLots', 'supplyPurchases', 'suppliers'],
}

const ownerShortcuts: PageId[] = [
  'productModels',
  'stock',
  'payWages',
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
