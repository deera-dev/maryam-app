import { advanceReaders } from '@/features/cash-advances/advance-roles'
import { batchListers, finishingStaff } from '@/features/finishing/finishing-roles'
import { adjustmentStaff } from '@/features/pay-adjustments/adjustment-roles'
import { payrollReaders } from '@/features/payroll/payroll-roles'
import { sewingReaders, sewingStaff } from '@/features/sewing/sewing-roles'
import { workerReaders } from '@/features/workers/worker-roles'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import type { AppPage } from './app-pages'

export const productionPages = {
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
  finishingBatches: {
    to: '/finishing/batches',
    name: messages.finishingBatch.title,
    icon: 'crate',
    roles: batchListers,
  },
  handOverGoods: {
    to: '/finishing/batches/new',
    name: messages.finishingBatch.add,
    icon: 'warehouse',
    roles: finishingStaff,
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
} satisfies Record<string, AppPage>
