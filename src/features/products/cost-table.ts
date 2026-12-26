import { formatDay } from '@/shared/format'
import { fileRows, type ListFile } from '@/shared/list/list-file'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { costDivisor, eachPiece } from './cost-lines'
import type { CostGap, CostSort, ListedCost } from './cost-requests'

const texts = messages.productModelCost

export function nameOfCost({ code, period_label }: ListedCost) {
  return joinFacts([code, period_label])
}

export function nameGaps(gaps: CostGap[]) {
  return gaps.map((gap) => texts.gapNames[gap]).join(', ')
}

const parts = [
  { id: 'fabric', label: texts.fabric, total: (cost: ListedCost) => cost.fabric_cost },
  { id: 'supply', label: texts.supply, total: (cost: ListedCost) => cost.supply_cost },
  { id: 'cutting', label: texts.cutting, total: (cost: ListedCost) => cost.cutting_cost },
  { id: 'sewing', label: texts.sewing, total: (cost: ListedCost) => cost.sewing_cost },
  { id: 'extra', label: texts.extra, total: (cost: ListedCost) => cost.extra_cost },
  {
    id: 'finishing',
    label: texts.finishing,
    total: (cost: ListedCost) => cost.finishing_cost,
  },
]

const storeAmounts = ({ store_costs }: ListedCost) =>
  store_costs.flatMap(({ unit_cost }) => unit_cost ?? [])

export const costFile: ListFile<ListedCost> = {
  name: 'hpp',
  toRows: (costs) =>
    fileRows(
      [
        [messages.cutting.code, ({ code }) => code],
        [messages.productModel.period, ({ period_label }) => period_label],
        [messages.cutting.date, ({ cut_on }) => cut_on],
        [messages.settings.statusLabel, ({ status }) => texts.statuses[status]],
        [messages.sewing.cut, ({ pieces }) => pieces],
        [messages.finishing.counts.received, ({ passed }) => passed],
        [texts.rejected, ({ rejected }) => rejected],
        [texts.fabric, ({ fabric_cost }) => fabric_cost],
        [texts.supply, ({ supply_cost }) => supply_cost],
        [texts.cutting, ({ cutting_cost }) => cutting_cost],
        [texts.sewing, ({ sewing_cost }) => sewing_cost],
        [texts.extra, ({ extra_cost }) => extra_cost],
        [texts.finishing, ({ finishing_cost }) => finishing_cost],
        [texts.total, ({ total_cost }) => total_cost],
        [texts.fixedCosts, ({ fixed_cost }) => fixed_cost],
        [texts.soFar, ({ cost_so_far }) => cost_so_far],
        [texts.production, ({ production_cost }) => production_cost],
        [
          texts.stores,
          ({ store_costs }) =>
            store_costs
              .flatMap(({ name, unit_cost }) =>
                unit_cost === null ? [] : [`${name} ${unit_cost}`],
              )
              .join(', '),
        ],
        [texts.notRecorded, ({ gaps }) => nameGaps(gaps)],
        [texts.rejectLoss, ({ reject_loss }) => reject_loss],
      ],
      costs,
    ),
}

export const costTable: Omit<ListTable<ListedCost, CostSort>, 'badge'> = {
  label: messages.cutting.code,
  sort: 'code',
  name: nameOfCost,
  page: ({ id }) => ({
    to: '/products/$modelId',
    params: { modelId: id },
    search: { tab: 'cost' },
  }),
  columns: [
    {
      id: 'cut-on',
      label: messages.cutting.date,
      sort: 'newest',
      text: ({ cut_on }) => formatDay(cut_on),
    },
    ...parts.map(({ id, label, total }) => ({
      id,
      label,
      amount: (cost: ListedCost) => eachPiece(total(cost), costDivisor(cost)) || null,
    })),
    {
      id: 'fixed',
      label: texts.fixedCosts,
      amount: ({ fixed_cost }) => fixed_cost,
    },
    {
      id: 'loss',
      label: texts.lossInTable,
      sort: 'reject_loss',
      amount: ({ reject_loss }) => reject_loss || null,
    },
    {
      id: 'so-far',
      label: texts.soFarInTable,
      amount: ({ production_cost, cost_so_far }) =>
        production_cost === null ? cost_so_far : null,
    },
    {
      id: 'production',
      label: texts.productionInTable,
      sort: 'unit_cost',
      amount: ({ production_cost }) => production_cost,
      missing: () => texts.incomplete,
    },
    {
      id: 'stores',
      label: texts.storeInTable,
      amount: (cost) => {
        const amounts = storeAmounts(cost)
        return amounts.length > 0 ? Math.min(...amounts) : null
      },
      until: (cost) => Math.max(...storeAmounts(cost)),
    },
  ],
}
