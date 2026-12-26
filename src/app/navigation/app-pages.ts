import type { LinkProps } from '@tanstack/react-router'
import { productReaders } from '@/features/products/product-roles'
import { supplierRoles } from '@/features/suppliers/supplier-roles'
import { isOpenTo, type PageRoles, type StaffBrand } from '@/shared/current-staff'
import { fabricEditors, fabricReaders } from '@/shared/fabrics/fabric-names'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { stockReaders } from '@/shared/stock/stock-roles'
import { distributionPages } from './distribution-pages'
import { financePages } from './finance-pages'
import { productionPages } from './production-pages'
import { reportPages } from './report-pages'
import { salaryPages } from './salary-pages'
import { salesPages } from './sales-pages'

export type PageId = keyof typeof messages.page

export type AppPage = {
  to: NonNullable<LinkProps['to']>
  name: string
  shortName?: string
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
  productCosts: {
    to: '/products/costs',
    name: messages.productModelCost.title,
    icon: 'coins',
    roles: 'cost',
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
  fabricOpenings: {
    to: '/fabrics/openings',
    name: messages.openingMaterial.fabricTitle,
    shortName: messages.openingStock.title,
    icon: 'warehouse',
    roles: fabricReaders,
  },
  cutFabrics: {
    to: '/fabrics/cuts',
    name: messages.cutFabric.title,
    icon: 'scissors',
    roles: fabricEditors,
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
  supplyOpenings: {
    to: '/supplies/openings',
    name: messages.openingMaterial.supplyTitle,
    shortName: messages.openingStock.title,
    icon: 'warehouse',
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
  ...productionPages,
  ...salesPages,
  ...distributionPages,
  ...financePages,
  ...reportPages,
  staff: { to: '/staff', name: messages.staff.title, icon: 'people', roles: [] },
  ...salaryPages,
  passwordRequests: {
    to: '/staff/password-requests',
    name: messages.passwordRequest.title,
    icon: 'lock',
    roles: 'owner',
  },
  problemReports: {
    to: '/problem-reports',
    name: messages.problemReport.title,
    icon: 'clipboard',
    roles: [],
  },
  history: {
    to: '/settings/history',
    name: messages.historyList.title,
    icon: 'history',
    roles: 'owner',
  },
  settings: {
    to: '/settings',
    name: messages.settings.title,
    icon: 'label',
    roles: [],
  },
}

export function mayOpen(brand: StaffBrand, page: PageId) {
  return isOpenTo(brand, appPages[page].roles)
}
