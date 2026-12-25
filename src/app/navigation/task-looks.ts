import type { IconName } from '@/shared/icons/shapes'
import type { TaskId } from './tasks'

export type Cloth = 1 | 2 | 3 | 4 | 5 | 6
type TaskLook = { icon: IconName; cloth: Cloth }

export const taskLooks: Record<TaskId, TaskLook> = {
  todayReport: { icon: 'bars', cloth: 1 },
  todayCash: { icon: 'wallet', cloth: 3 },
  approveStaff: { icon: 'personApproved', cloth: 2 },
  staff: { icon: 'people', cloth: 6 },
  brandSettings: { icon: 'label', cloth: 5 },
  productModels: { icon: 'newGown', cloth: 2 },
  modelCosts: { icon: 'priceTag', cloth: 1 },
  receiveFabric: { icon: 'fabricArrives', cloth: 1 },
  fabrics: { icon: 'foldedFabric', cloth: 3 },
  fabricLots: { icon: 'crate', cloth: 4 },
  suppliers: { icon: 'shop', cloth: 5 },
  buySupply: { icon: 'basket', cloth: 3 },
  useSupply: { icon: 'measuringTape', cloth: 5 },
  supplies: { icon: 'spool', cloth: 4 },
  supplyPurchases: { icon: 'receipt', cloth: 6 },
  recordCutting: { icon: 'scissors', cloth: 6 },
  handToSewing: { icon: 'sewingMachine', cloth: 4 },
  handToTailor: { icon: 'needle', cloth: 1 },
  receiveSewing: { icon: 'gown', cloth: 5 },
  workers: { icon: 'people', cloth: 6 },
  payWages: { icon: 'coins', cloth: 3 },
  recordFinishing: { icon: 'iron', cloth: 2 },
  handToWarehouse: { icon: 'warehouse', cloth: 3 },
  sell: { icon: 'shoppingBag', cloth: 1 },
  takeReturn: { icon: 'comesBack', cloth: 2 },
  closeCash: { icon: 'lock', cloth: 3 },
  shipGoods: { icon: 'box', cloth: 6 },
  newOrder: { icon: 'clipboard', cloth: 4 },
  recordExpense: { icon: 'moneyOut', cloth: 2 },
  payDebt: { icon: 'dueDate', cloth: 1 },
  makePayslip: { icon: 'payslip', cloth: 3 },
}

export const clothClasses: Record<Cloth, string> = {
  1: 'satin satin-small bg-cloth-1 bg-position-[0_-4rem]',
  2: 'satin satin-small bg-cloth-2 bg-position-[-22rem_-2rem]',
  3: 'satin satin-small bg-cloth-3 bg-position-[-9rem_-4rem]',
  4: 'satin satin-small bg-cloth-4 bg-position-[-31rem_-2rem]',
  5: 'satin satin-small bg-cloth-5 bg-position-[-16rem_-3rem]',
  6: 'satin satin-small bg-cloth-6 bg-position-[-27rem_-4rem]',
}
