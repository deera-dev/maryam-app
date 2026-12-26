import type { StaffBrand } from '@/shared/current-staff'
import type { IconName } from '@/shared/icons/shapes'
import { messages } from '@/shared/messages'
import { appPages, mayOpen, type PageId } from './app-pages'

export type SectionId = keyof typeof messages.section

type Section = { icon: IconName; pages: PageId[]; actions?: PageId[] }

const sections: Record<SectionId, Section> = {
  products: {
    icon: 'gown',
    pages: ['products', 'productCosts', 'stockCounts', 'stockMovements', 'openingStock'],
  },
  fabrics: {
    icon: 'foldedFabric',
    pages: ['fabrics', 'fabricLots', 'fabricOpenings'],
    actions: ['receiveFabric'],
  },
  supplies: {
    icon: 'spool',
    pages: ['supplies', 'supplyPurchases', 'supplyUsages', 'supplyOpenings'],
    actions: ['buySupply', 'useSupply'],
  },
  suppliers: { icon: 'shop', pages: ['suppliers'] },
  cutting: { icon: 'scissors', pages: ['workOrders'], actions: ['recordCutting'] },
  sewing: { icon: 'needle', pages: ['handToTailor', 'sewingCards', 'receiveSewing'] },
  finishing: {
    icon: 'iron',
    pages: [
      'finishing',
      'finishingWork',
      'finishingDefects',
      'finishingWorkers',
      'finishingBatches',
    ],
    actions: ['recordFinishingWork', 'handOverGoods'],
  },
  wages: {
    icon: 'coins',
    pages: ['payWages', 'workers', 'cashAdvances', 'payAdjustments', 'deductions'],
  },
  sales: {
    icon: 'shoppingBag',
    pages: ['sales', 'returns', 'cashClosings'],
    actions: ['sell', 'closeDrawer'],
  },
  deliveries: {
    icon: 'box',
    pages: ['deliveries', 'orders', 'orderReturns', 'resellers', 'customers'],
    actions: ['newOrder', 'shipGoods'],
  },
  money: {
    icon: 'wallet',
    pages: ['cash', 'debts', 'cashBalances', 'cashTransfers', 'cashCategories'],
    actions: ['recordCash'],
  },
  reports: {
    icon: 'bars',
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
  staff: {
    icon: 'people',
    pages: [
      'staff',
      'salaries',
      'staffAdvances',
      'salaryAdjustments',
      'passwordRequests',
    ],
  },
  settings: { icon: 'label', pages: ['settings', 'history', 'problemReports'] },
}

export function menuSections(brand: StaffBrand) {
  return (Object.keys(sections) as SectionId[]).flatMap((id) => {
    const { icon, pages, actions = [] } = sections[id]
    const open = pages.filter((page) => mayOpen(brand, page))
    const [first] = open
    if (!first) return []
    return {
      id,
      icon,
      ...messages.section[id],
      to: appPages[first].to,
      pages: open,
      actions: actions.filter((page) => mayOpen(brand, page)),
    }
  })
}

export type MenuSection = ReturnType<typeof menuSections>[number]

function isUnder(path: string, page: PageId) {
  const { to } = appPages[page]
  return path === to || path.startsWith(`${to}/`)
}

export function sectionAt(brand: StaffBrand, path: string) {
  return menuSections(brand).find(({ pages, actions }) =>
    [...pages, ...actions].some((page) => isUnder(path, page)),
  )
}
