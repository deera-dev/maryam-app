import { advanceStaff } from '@/features/cash-advances/advance-roles'
import { customerKeepers } from '@/features/customers/customer-roles'
import { orderKeepers } from '@/features/distribution/orders/order-roles'
import { finishingStaff } from '@/features/finishing/finishing-roles'
import { adjustmentStaff } from '@/features/pay-adjustments/adjustment-roles'
import { payrollReaders } from '@/features/payroll/payroll-roles'
import { shiftingStaff } from '@/features/print-settings/printing-roles'
import { sewingStaff } from '@/features/sewing/sewing-roles'
import { supplierRoles } from '@/features/suppliers/supplier-roles'
import { workerEditors } from '@/features/workers/worker-roles'
import { fabricEditors } from '@/shared/fabrics/fabric-names'
import { messages } from '@/shared/messages'
import { cuttingRecorders } from '@/shared/product-models/model-roles'
import { locationKeepers } from '@/shared/stock/stock-roles'
import { appPages } from '../navigation/app-pages'
import type { Feature } from './features'
import { openingPlaces, type Place } from './opening-places'

const texts = messages.search

const places: Place[] = [
  {
    id: 'newProblemReport',
    to: '/problem-reports/new',
    name: messages.problemReport.add,
    page: 'problemReports',
    roles: [],
  },
  {
    id: 'newWorkOrder',
    to: '/cutting/orders/new',
    name: messages.workOrder.add,
    page: 'workOrders',
    roles: cuttingRecorders,
  },
  {
    id: 'newFabric',
    to: '/fabrics/new',
    name: messages.fabric.add,
    page: 'fabrics',
    roles: fabricEditors,
  },
  {
    id: 'newSupply',
    to: '/supplies/new',
    name: messages.supply.add,
    page: 'supplies',
    roles: [],
  },
  {
    id: 'newSupplier',
    to: '/suppliers/new',
    name: messages.supplier.add,
    page: 'suppliers',
    roles: supplierRoles,
  },
  {
    id: 'newFinishingDefect',
    to: '/finishing/defects/new',
    name: messages.finishingDefect.add,
    page: 'finishingDefects',
    roles: finishingStaff,
  },
  {
    id: 'newSewingCards',
    to: '/sewing/cards/new',
    name: messages.manyCards.title,
    page: 'handToTailor',
    roles: sewingStaff,
  },
  {
    id: 'newWorker',
    to: '/workers/new',
    name: messages.worker.add,
    page: 'workers',
    roles: workerEditors,
  },
  {
    id: 'workerSheet',
    to: '/workers/fill',
    name: messages.workerSheet.title,
    page: 'workers',
    roles: workerEditors,
  },
  {
    id: 'newCashAdvance',
    to: '/cash-advances/new',
    name: messages.cashAdvance.add,
    page: 'cashAdvances',
    roles: advanceStaff,
  },
  {
    id: 'newPayAdjustment',
    to: '/pay-adjustments/new',
    name: messages.payAdjustment.add,
    page: 'payAdjustments',
    roles: adjustmentStaff,
  },
  {
    id: 'newReseller',
    to: '/resellers/new',
    name: messages.reseller.add,
    page: 'resellers',
    roles: orderKeepers,
  },
  {
    id: 'newCustomer',
    to: '/customers/new',
    name: messages.customer.add,
    page: 'customers',
    roles: customerKeepers,
  },
  {
    id: 'newStaffAdvance',
    to: '/staff-advances/new',
    name: messages.staffAdvance.add,
    page: 'staffAdvances',
    roles: 'salary',
  },
  {
    id: 'newSalaryAdjustment',
    to: '/salary-adjustments/new',
    name: messages.salaryAdjustment.add,
    page: 'salaryAdjustments',
    roles: 'salary',
  },
  {
    id: 'newStockCount',
    to: '/stock/counts/new',
    name: messages.stockCount.start,
    page: 'stockCounts',
    roles: locationKeepers,
  },
  {
    id: 'fillSpreads',
    to: '/cutting/spreads',
    name: messages.cuttingWage.fill,
    page: 'recordCutting',
    roles: cuttingRecorders,
  },
  {
    id: 'priceList',
    to: '/products/prices',
    name: messages.priceList.title,
    page: 'products',
    roles: 'owner',
  },
  {
    id: 'costSheet',
    to: '/products/costs/fill',
    name: messages.costSheet.title,
    page: 'products',
    roles: 'set_cost',
  },
  ...openingPlaces,
  {
    id: 'newCashTransfer',
    to: '/finance/transfers/new',
    name: messages.cashTransfer.add,
    page: 'cashTransfers',
    roles: 'money',
  },
  {
    id: 'newCashCategory',
    to: '/finance/categories/new',
    name: messages.cashCategory.add,
    page: 'cashCategories',
    roles: 'money',
  },
  {
    id: 'newStaff',
    to: '/staff/new',
    name: messages.staff.create,
    page: 'staff',
    roles: 'owner',
  },
  {
    id: 'workerBooks',
    to: '/print/worker-books',
    name: messages.payrollPrint.books,
    page: 'payWages',
    roles: payrollReaders,
  },
  {
    id: 'printShift',
    to: '/print/shift',
    name: messages.printing.shift,
    page: 'settings',
    roles: shiftingStaff,
  },
]

export const newRecordPlaces: Feature[] = places.map(({ page, ...place }) => ({
  ...place,
  about: texts.inside.replace('{place}', appPages[page].name),
  words: texts.places[place.id],
  icon: appPages[page].icon,
}))
