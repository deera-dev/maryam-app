import { settingsHistoryTables } from '@/features/brand-settings/settings-history'
import { customerHistory } from '@/features/customers/customer-history'
import { cutterHistoryTables } from '@/features/cutting/cutter-history'
import { cuttingRateHistory } from '@/features/cutting-wages/rate-history'
import { deliveryHistory } from '@/features/distribution/delivery-history'
import { orderHistory } from '@/features/distribution/orders/order-history'
import { resellerHistory } from '@/features/distribution/resellers/reseller-history'
import { orderReturnHistory } from '@/features/distribution/returns/order-return-history'
import { fabricHistoryTables } from '@/features/fabrics/fabric-history'
import { paymentHistoryTables } from '@/features/finance/debts/payment-history'
import { financeHistoryTables } from '@/features/finance/finance-history'
import { batchHistory } from '@/features/finishing/describe-batch'
import { taskHistory } from '@/features/finishing/task-history'
import { fixedCostHistory } from '@/features/fixed-costs/fixed-cost-history'
import { slipHistoryTables } from '@/features/payroll/slip-history'
import { saleHistory } from '@/features/pos/sale-history'
import { modelHistoryTables } from '@/features/products/model-history'
import { purchaseHistoryTables } from '@/features/purchases/purchase-history'
import { reasonHistory } from '@/features/reject-reasons/reason-history'
import { salaryHistoryTables } from '@/features/salaries/salary-history'
import { cardHistoryTables } from '@/features/sewing/card-history'
import { staffHistoryTables } from '@/features/staff/staff-history'
import { standardCostHistory } from '@/features/standard-costs/standard-cost-history'
import { openingHistory } from '@/features/stock/opening-history'
import { countHistory } from '@/features/stock-counts/count-history'
import { supplierHistoryTables } from '@/features/suppliers/supplier-history'
import { supplyHistoryTables } from '@/features/supplies/supply-history'
import { reportHistoryTables } from '@/features/support/report-history'
import { workshopHistoryTables } from '@/features/wages/wage-history'
import { workOrderHistory } from '@/features/work-orders/work-order-history'
import { workerHistoryTables } from '@/features/workers/worker-history'
import type { HistoryTables } from '@/shared/history/describe-history'
import { countedTables } from './counted-tables'
import { moneyTables } from './money-tables'
import { officeTables } from './office-tables'
import { productionTables } from './production-tables'

export const allHistoryTables: HistoryTables = {
  ...settingsHistoryTables,
  ...customerHistory,
  ...cutterHistoryTables,
  ...cuttingRateHistory,
  ...deliveryHistory,
  ...orderHistory,
  ...orderReturnHistory,
  ...resellerHistory,
  ...fabricHistoryTables,
  ...paymentHistoryTables,
  ...financeHistoryTables,
  ...batchHistory,
  ...taskHistory,
  ...slipHistoryTables,
  ...saleHistory,
  ...modelHistoryTables,
  ...fixedCostHistory,
  ...standardCostHistory,
  ...purchaseHistoryTables,
  ...reasonHistory,
  ...salaryHistoryTables,
  ...cardHistoryTables,
  ...staffHistoryTables,
  ...openingHistory,
  ...countHistory,
  ...supplierHistoryTables,
  ...supplyHistoryTables,
  ...reportHistoryTables,
  ...workshopHistoryTables,
  ...workOrderHistory,
  ...workerHistoryTables,
  ...productionTables,
  ...countedTables,
  ...moneyTables,
  ...officeTables,
}
