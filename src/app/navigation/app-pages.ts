import type { LinkProps } from '@tanstack/react-router'
import { advanceReaders } from '@/features/cash-advances/advance-roles'
import { adjustmentStaff } from '@/features/pay-adjustments/adjustment-roles'
import { payrollReaders } from '@/features/payroll/payroll-roles'
import { productReaders } from '@/features/products/product-roles'
import { sewingReaders, sewingStaff } from '@/features/sewing/sewing-roles'
import { supplierRoles } from '@/features/suppliers/supplier-roles'
import { workerReaders } from '@/features/workers/worker-roles'
import { holdsRole, type StaffBrand, type StaffRole } from '@/shared/current-staff'
import { fabricEditors, fabricReaders } from '@/shared/fabrics/fabric-names'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { locationKeepers, stockReaders } from '@/shared/stock/stock-roles'

export type PageId = keyof typeof messages.page

export type PageRoles = StaffRole[] | 'owner'

type AppPage = {
  to: NonNullable<LinkProps['to']>
  name: string
  icon: IconName
  roles: PageRoles
}

export const appPages: Record<PageId, AppPage> = {
  products: {
    to: '/products',
    name: messages.product.title,
    icon: 'gown',
    roles: productReaders,
  },
  stockCounts: {
    to: '/stock/counts',
    name: messages.stockCount.title,
    icon: 'clipboard',
    roles: stockReaders,
  },
  stockMovements: {
    to: '/stock/movements',
    name: messages.stockMovement.title,
    icon: 'history',
    roles: stockReaders,
  },
  openingStock: {
    to: '/stock/openings',
    name: messages.openingStock.title,
    icon: 'warehouse',
    roles: stockReaders,
  },
  fabrics: {
    to: '/fabrics',
    name: messages.fabric.title,
    icon: 'foldedFabric',
    roles: fabricReaders,
  },
  fabricLots: {
    to: '/fabrics/lots',
    name: messages.fabricLot.title,
    icon: 'crate',
    roles: fabricReaders,
  },
  receiveFabric: {
    to: '/fabrics/receive',
    name: messages.receiveFabric.title,
    icon: 'fabricArrives',
    roles: fabricEditors,
  },
  supplies: {
    to: '/supplies',
    name: messages.supply.title,
    icon: 'spool',
    roles: ['finance'],
  },
  supplyPurchases: {
    to: '/supplies/purchases',
    name: messages.supplyPurchase.title,
    icon: 'receipt',
    roles: ['finance'],
  },
  supplyUsages: {
    to: '/supplies/usages',
    name: messages.supplyUsage.listTitle,
    icon: 'history',
    roles: ['finance'],
  },
  buySupply: {
    to: '/supplies/buy',
    name: messages.buySupply.title,
    icon: 'basket',
    roles: [],
  },
  useSupply: {
    to: '/supplies/use',
    name: messages.supplyUsage.title,
    icon: 'measuringTape',
    roles: [],
  },
  suppliers: {
    to: '/suppliers',
    name: messages.supplier.title,
    icon: 'shop',
    roles: supplierRoles,
  },
  workOrders: {
    to: '/cutting/orders',
    name: messages.workOrder.title,
    icon: 'clipboard',
    roles: cuttingRecorders,
  },
  recordCutting: {
    to: '/cutting',
    name: messages.cutting.title,
    icon: 'scissors',
    roles: cuttingRecorders,
  },
  handToTailor: {
    to: '/sewing',
    name: messages.sewing.title,
    icon: 'needle',
    roles: sewingReaders,
  },
  receiveSewing: {
    to: '/sewing/scan',
    name: messages.scan.title,
    icon: 'gown',
    roles: sewingStaff,
  },
  sewingCards: {
    to: '/sewing-cards',
    name: messages.sewingCard.title,
    icon: 'clipboard',
    roles: sewingReaders,
  },
  payWages: {
    to: '/payroll',
    name: messages.payroll.title,
    icon: 'coins',
    roles: payrollReaders,
  },
  workers: {
    to: '/workers',
    name: messages.worker.title,
    icon: 'people',
    roles: workerReaders,
  },
  cashAdvances: {
    to: '/cash-advances',
    name: messages.cashAdvance.title,
    icon: 'wallet',
    roles: advanceReaders,
  },
  payAdjustments: {
    to: '/pay-adjustments',
    name: messages.payAdjustment.title,
    icon: 'receipt',
    roles: adjustmentStaff,
  },
  deductions: {
    to: '/deductions',
    name: messages.deduction.title,
    icon: 'priceTag',
    roles: sewingReaders,
  },
  deliveries: {
    to: '/deliveries',
    name: messages.delivery.title,
    icon: 'receipt',
    roles: stockReaders,
  },
  shipGoods: {
    to: '/deliveries/new',
    name: messages.delivery.send,
    icon: 'box',
    roles: locationKeepers,
  },
  staff: { to: '/staff', name: messages.staff.title, icon: 'people', roles: [] },
  passwordRequests: {
    to: '/staff/password-requests',
    name: messages.passwordRequest.title,
    icon: 'lock',
    roles: 'owner',
  },
  settings: {
    to: '/settings',
    name: messages.settings.title,
    icon: 'label',
    roles: [],
  },
}

export function isOpenTo(brand: StaffBrand, roles: PageRoles) {
  return roles === 'owner' ? brand.is_owner : holdsRole(brand, roles)
}

export function mayOpen(brand: StaffBrand, page: PageId) {
  return isOpenTo(brand, appPages[page].roles)
}
