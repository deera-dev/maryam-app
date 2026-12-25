import { Link, type LinkProps } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { TaskId } from './tasks'

const taskPages: Partial<Record<TaskId, LinkProps['to']>> = {
  brandSettings: '/settings',
  approveStaff: '/staff',
  staff: '/staff',
  passwordRequests: '/staff/password-requests',
  suppliers: '/suppliers',
  fabrics: '/fabrics',
  receiveFabric: '/fabrics/receive',
  fabricLots: '/fabrics/lots',
  buySupply: '/supplies/buy',
  useSupply: '/supplies/use',
  supplies: '/supplies',
  supplyPurchases: '/supplies/purchases',
  handToTailor: '/sewing',
  receiveSewing: '/sewing/scan',
  sewingCards: '/sewing-cards',
  deductions: '/deductions',
  payWages: '/payroll',
  cashAdvances: '/cash-advances',
  payAdjustments: '/pay-adjustments',
  workers: '/workers',
  recordCutting: '/cutting',
  productModels: '/models',
  stock: '/stock',
  stockMovements: '/stock/movements',
  openingStock: '/stock/openings',
  stockCounts: '/stock/counts',
  shipGoods: '/deliveries/new',
  deliveries: '/deliveries',
}

type TaskLinkProps = { task: TaskId; className: string; children: ReactNode }

export function TaskLink({ task, ...props }: TaskLinkProps) {
  const page = taskPages[task]
  if (page) return <Link to={page} {...props} />
  return <Link to="/tasks/$task" params={{ task }} {...props} />
}
