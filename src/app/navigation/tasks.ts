import {
  Banknote,
  Boxes,
  ChartColumn,
  ClipboardList,
  HandCoins,
  Layers,
  type LucideIcon,
  PackageCheck,
  PackageMinus,
  PackageOpen,
  PackagePlus,
  ReceiptText,
  Scissors,
  Settings,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Spool,
  Store,
  Tag,
  Truck,
  Undo2,
  UserCheck,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react'
import { managesBrand, type StaffBrand, type StaffRole } from '@/shared/current-staff'
import type { messages } from '@/shared/messages'

export type TaskId = keyof typeof messages.task
export type GroupId = keyof typeof messages.taskGroup

export const taskIcons: Record<TaskId, LucideIcon> = {
  todayReport: ChartColumn,
  todayCash: Wallet,
  approveStaff: UserCheck,
  staff: Users,
  brandSettings: Settings,
  productModels: Shirt,
  modelCosts: Tag,
  receiveFabric: Layers,
  fabrics: Warehouse,
  fabricLots: PackagePlus,
  suppliers: Store,
  buySupply: ShoppingCart,
  useSupply: PackageMinus,
  supplies: Spool,
  supplyPurchases: ReceiptText,
  recordCutting: Scissors,
  handToSewing: PackageOpen,
  handToTailor: PackageOpen,
  receiveSewing: PackageCheck,
  payWages: HandCoins,
  recordFinishing: ClipboardList,
  handToWarehouse: Boxes,
  sell: ShoppingBag,
  takeReturn: Undo2,
  closeCash: Wallet,
  shipGoods: Truck,
  newOrder: ClipboardList,
  recordExpense: Banknote,
  payDebt: ReceiptText,
  makePayslip: ReceiptText,
}

const roleTasks: Record<StaffRole, TaskId[]> = {
  admin: ['staff', 'productModels', 'modelCosts', 'buySupply', 'useSupply', 'supplies'],
  fabric_warehouse: [
    'receiveFabric',
    'recordCutting',
    'fabrics',
    'fabricLots',
    'suppliers',
    'productModels',
  ],
  cutting: ['recordCutting', 'productModels', 'handToSewing'],
  sewing: ['handToTailor', 'receiveSewing', 'payWages'],
  finishing: ['receiveSewing', 'recordFinishing', 'handToWarehouse'],
  cashier: ['sell', 'takeReturn', 'closeCash'],
  distribution: ['shipGoods', 'newOrder'],
  finance: [
    'recordExpense',
    'payDebt',
    'makePayslip',
    'fabricLots',
    'supplyPurchases',
    'suppliers',
  ],
}

const ownerTasks: TaskId[] = ['todayReport', 'todayCash', 'approveStaff']

const taskGroups: [GroupId, TaskId[]][] = [
  ['reports', ['todayReport', 'todayCash']],
  ['fabric', ['receiveFabric', 'fabrics', 'fabricLots', 'suppliers']],
  ['supplies', ['buySupply', 'useSupply', 'supplies', 'supplyPurchases']],
  ['production', ['recordCutting', 'productModels', 'modelCosts', 'handToSewing']],
  ['sewing', ['handToTailor', 'receiveSewing', 'recordFinishing', 'handToWarehouse']],
  ['store', ['sell', 'takeReturn', 'closeCash', 'shipGoods', 'newOrder']],
  ['money', ['recordExpense', 'payDebt', 'payWages', 'makePayslip']],
  ['settings', ['staff', 'brandSettings']],
]

export function homeTasks({ is_owner, roles }: StaffBrand): TaskId[] {
  return [
    ...new Set([
      ...(is_owner ? ownerTasks : []),
      ...roles.flatMap((role) => roleTasks[role]),
    ]),
  ]
}

export function menuGroups(brand: StaffBrand) {
  const allowed = new Set(homeTasks(brand))
  return taskGroups
    .map(([group, tasks]) => ({
      group,
      tasks: managesBrand(brand) ? tasks : tasks.filter((task) => allowed.has(task)),
    }))
    .filter(({ tasks }) => tasks.length > 0)
}
