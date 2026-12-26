import { ReportScreen } from './report-screen'
import { productionReport } from './views/production-report'

export function ProductionReportPage() {
  return <ReportScreen report={productionReport} />
}
