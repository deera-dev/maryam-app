import { formatDay } from '@/shared/format'
import { fileRows, type ListFile } from '@/shared/list/list-file'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { CostSort, ListedCost } from './cost-requests'

const texts = messages.productModelCost

export function nameOfCost({ code, period_label }: ListedCost) {
  return joinFacts([code, period_label])
}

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
        [texts.sewing, ({ sewing_cost }) => sewing_cost],
        [texts.extra, ({ extra_cost }) => extra_cost],
        [texts.finishing, ({ finishing_cost }) => finishing_cost],
        [texts.total, ({ total_cost }) => total_cost],
        [texts.perPiece, ({ unit_cost }) => unit_cost],
        [texts.rejectLoss, ({ reject_loss }) => reject_loss],
      ],
      costs,
    ),
}

export const costTable: Omit<ListTable<ListedCost, CostSort>, 'badge'> = {
  label: messages.cutting.code,
  sort: 'code',
  name: nameOfCost,
  page: ({ id }) => ({ to: '/products/$modelId', params: { modelId: id } }),
  columns: [
    {
      id: 'cut-on',
      label: messages.cutting.date,
      sort: 'newest',
      text: ({ cut_on }) => formatDay(cut_on),
    },
    { id: 'fabric', label: texts.fabric, amount: ({ fabric_cost }) => fabric_cost },
    { id: 'supply', label: texts.supply, amount: ({ supply_cost }) => supply_cost },
    { id: 'sewing', label: texts.sewing, amount: ({ sewing_cost }) => sewing_cost },
    { id: 'extra', label: texts.extra, amount: ({ extra_cost }) => extra_cost },
    {
      id: 'finishing',
      label: texts.finishing,
      amount: ({ finishing_cost }) => finishing_cost,
    },
    {
      id: 'loss',
      label: texts.lossInTable,
      sort: 'reject_loss',
      amount: ({ reject_loss }) => reject_loss,
    },
    {
      id: 'unit',
      label: texts.unitInTable,
      sort: 'unit_cost',
      amount: ({ unit_cost }) => unit_cost,
    },
  ],
}
