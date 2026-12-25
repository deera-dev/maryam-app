import { managesBrand, type StaffBrand, type StaffRole } from '@/shared/current-staff'
import type { messages } from '@/shared/messages'

export type TaskId = keyof typeof messages.task
export type GroupId = keyof typeof messages.taskGroup

const roleTasks: Record<StaffRole, TaskId[]> = {
  admin: ['products', 'staff', 'modelCosts', 'buySupply', 'useSupply', 'supplies'],
  fabric_warehouse: [
    'receiveFabric',
    'recordCutting',
    'fabrics',
    'fabricLots',
    'suppliers',
    'products',
  ],
  cutting: ['recordCutting', 'products', 'handToSewing'],
  sewing: [
    'handToTailor',
    'receiveSewing',
    'sewingCards',
    'payWages',
    'cashAdvances',
    'workers',
  ],
  finishing: ['receiveSewing', 'recordFinishing', 'handToWarehouse'],
  cashier: ['sell', 'takeReturn', 'closeCash', 'deliveries', 'products', 'stockCounts'],
  distribution: [
    'shipGoods',
    'deliveries',
    'products',
    'stockMovements',
    'openingStock',
    'stockCounts',
    'newOrder',
  ],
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

const ownerOnly = new Set<TaskId>(['passwordRequests'])

const taskGroups: [GroupId, TaskId[]][] = [
  ['stock', ['products', 'stockMovements', 'openingStock', 'stockCounts']],
  ['reports', ['todayReport', 'todayCash']],
  ['fabric', ['receiveFabric', 'fabrics', 'fabricLots', 'suppliers']],
  ['supplies', ['buySupply', 'useSupply', 'supplies', 'supplyPurchases']],
  ['production', ['recordCutting', 'products', 'modelCosts', 'handToSewing']],
  [
    'sewing',
    [
      'handToTailor',
      'receiveSewing',
      'sewingCards',
      'recordFinishing',
      'handToWarehouse',
      'workers',
    ],
  ],
  ['store', ['sell', 'takeReturn', 'closeCash', 'shipGoods', 'deliveries', 'newOrder']],
  [
    'money',
    [
      'recordExpense',
      'payDebt',
      'payWages',
      'cashAdvances',
      'payAdjustments',
      'deductions',
      'makePayslip',
    ],
  ],
  ['settings', ['staff', 'passwordRequests', 'brandSettings']],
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
      tasks: tasks.filter((task) =>
        ownerOnly.has(task) ? brand.is_owner : managesBrand(brand) || allowed.has(task),
      ),
    }))
    .filter(({ tasks }) => tasks.length > 0)
}
