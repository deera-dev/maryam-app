import type { IconName } from '@/shared/icons/shapes'
import type { messages } from '@/shared/messages'
import type { PageId } from './app-pages'

export type SectionId = keyof typeof messages.section
export type LinkId = keyof typeof messages.menu.links

type PageGroup = { pages: PageId[]; actions?: PageId[] }

type Section = {
  icon: IconName
  groups: PageGroup[]
  links?: Partial<Record<LinkId, PageId[]>>
}

const cutting: PageGroup = {
  pages: ['production', 'workOrders'],
  actions: ['recordCutting'],
}
const sewing: PageGroup = { pages: ['handToTailor', 'sewingCards', 'receiveSewing'] }
const finishing: PageGroup = {
  pages: [
    'finishing',
    'finishingWork',
    'finishingDefects',
    'finishingWorkers',
    'finishingBatches',
  ],
  actions: ['recordFinishingWork', 'handOverGoods'],
}
const fabrics: PageGroup = {
  pages: ['fabrics', 'fabricLots', 'fabricOpenings'],
  actions: ['receiveFabric', 'cutFabrics'],
}
const supplies: PageGroup = {
  pages: ['supplies', 'supplyPurchases', 'supplyUsages', 'supplyOpenings'],
  actions: ['buySupply', 'useSupply'],
}
const suppliers: PageGroup = { pages: ['suppliers'] }
const accounts: PageGroup = { pages: ['staff', 'passwordRequests'] }

function everyPage({ pages, actions = [] }: PageGroup) {
  return [...pages, ...actions]
}

export const sections: Record<SectionId, Section> = {
  products: {
    icon: 'gown',
    groups: [
      {
        pages: [
          'products',
          'productCosts',
          'stockCounts',
          'stockMovements',
          'openingStock',
        ],
      },
    ],
  },
  production: {
    icon: 'scissors',
    groups: [cutting, sewing, finishing],
    links: {
      workOrders: ['workOrders'],
      recordCutting: ['recordCutting'],
      sewing: everyPage(sewing),
      finishing: everyPage(finishing),
    },
  },
  materials: {
    icon: 'foldedFabric',
    groups: [fabrics, supplies, suppliers],
    links: {
      fabrics: everyPage(fabrics),
      supplies: everyPage(supplies),
      suppliers: everyPage(suppliers),
    },
  },
  deliveries: {
    icon: 'box',
    groups: [
      {
        pages: ['deliveries', 'orders', 'orderReturns', 'resellers', 'customers'],
        actions: ['newOrder', 'shipGoods'],
      },
    ],
  },
  sales: {
    icon: 'shoppingBag',
    groups: [
      { pages: ['sales', 'returns', 'cashClosings'], actions: ['sell', 'closeDrawer'] },
    ],
  },
  pay: {
    icon: 'coins',
    groups: [
      {
        pages: [
          'payWages',
          'salaries',
          'workers',
          'cashAdvances',
          'staffAdvances',
          'payAdjustments',
          'salaryAdjustments',
          'deductions',
        ],
      },
    ],
    links: {
      wages: ['payWages', 'workers', 'payAdjustments', 'deductions'],
      salaries: ['salaries', 'salaryAdjustments'],
      cashAdvances: ['cashAdvances', 'staffAdvances'],
    },
  },
  money: {
    icon: 'wallet',
    groups: [
      {
        pages: ['cash', 'debts', 'cashBalances', 'cashTransfers', 'cashCategories'],
        actions: ['recordCash'],
      },
    ],
  },
  reports: {
    icon: 'bars',
    groups: [
      {
        pages: [
          'salesReport',
          'profitReport',
          'stockReport',
          'productionReport',
          'wagesReport',
          'cashReport',
          'materialsReport',
          'rejectsReport',
        ],
      },
    ],
  },
  settings: {
    icon: 'label',
    groups: [{ pages: ['settings', 'history', 'problemReports'] }, accounts],
    links: { staff: everyPage(accounts) },
  },
}
