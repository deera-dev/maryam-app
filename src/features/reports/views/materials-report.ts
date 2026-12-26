import { messages } from '@/shared/messages'
import type { ReportRow } from '../report-requests'
import { drillSearch, type ReportSearch } from '../report-search'
import type { Report, ReportColumn, ReportLink } from '../report-types'
import { monthView } from './period-views'

const texts = messages.report
const { amounts } = texts
const units: Record<string, string> = {
  ...messages.fabric.units,
  ...messages.supply.units,
}

const models: ReportColumn = {
  key: 'models',
  label: amounts.models,
  kind: 'models',
  isPlain: true,
}
const material: ReportColumn[] = [
  { key: 'quantity', label: amounts.used, kind: 'number' },
  models,
  { key: 'cost', label: amounts.materialCost, kind: 'money', isSummed: true },
]
const costs: ReportColumn[] = [
  { key: 'fabric_cost', label: amounts.fabricCost, kind: 'money', isSummed: true },
  { key: 'supply_cost', label: amounts.supplyCost, kind: 'money', isSummed: true },
  { key: 'cost', label: amounts.materialCost, kind: 'money', isSummed: true },
]

const toReport = (search: ReportSearch): ReportLink => ({
  to: '/reports/materials',
  search,
})
const toModels = ({ record_id, name }: ReportRow, search: ReportSearch) =>
  record_id
    ? toReport({ ...drillSearch(search, 'model'), of: record_id, about: name ?? '' })
    : null
const unitOf = ({ tag }: ReportRow) => (tag ? (units[tag] ?? null) : null)

export const materialsReport: Report = {
  kind: 'materials',
  title: texts.titles.materials,
  icon: 'foldedFabric',
  roles: 'profit',
  searchLabel: texts.searches.materials,
  empty: texts.empties.materials,
  views: [
    {
      by: 'fabric',
      label: texts.countings.fabric,
      nameLabel: texts.names.fabric,
      main: 'cost',
      columns: material,
      detail: unitOf,
      open: toModels,
    },
    {
      by: 'supply',
      label: texts.countings.supply,
      nameLabel: texts.names.supply,
      main: 'cost',
      columns: material,
      detail: unitOf,
      open: toModels,
    },
    monthView({ main: 'cost', columns: costs, toReport, next: 'model' }),
    {
      by: 'model',
      label: texts.countings.model,
      nameLabel: texts.names.model,
      main: 'cost',
      columns: costs,
      open: ({ record_id }) =>
        record_id
          ? {
              to: '/products/$modelId',
              params: { modelId: record_id },
              search: { tab: 'cost' },
            }
          : null,
    },
  ],
  totals: [
    { key: 'cost', label: amounts.materialCost, kind: 'money' },
    { key: 'fabric_cost', label: amounts.fabricCost, kind: 'money' },
    { key: 'supply_cost', label: amounts.supplyCost, kind: 'money' },
  ],
}
