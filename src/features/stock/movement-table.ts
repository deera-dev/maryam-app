import type { StaffBrand } from '@/shared/current-staff'
import { formatDayAndTime } from '@/shared/format'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import type { QuantitySort, StockMovement } from '@/shared/stock/movement-queries'
import { describeSource, sourcePage } from '@/shared/stock/movement-source'
import { describeSizes } from '@/shared/stock/stock-lines'

const texts = messages.stockMovement

export const movementTable = (
  brand: StaffBrand,
): ListTable<StockMovement, QuantitySort> => ({
  label: messages.cutting.code,
  sort: 'code',
  name: ({ model_code, period_label }) => joinFacts([model_code, period_label]),
  detail: ({ document_number }) => document_number ?? '',
  page: (movement) => sourcePage(movement, brand),
  columns: [
    { id: 'source', label: texts.source, text: describeSource },
    {
      id: 'place',
      label: messages.location.title,
      text: ({ location_name }) => location_name,
    },
    {
      id: 'date',
      label: texts.date,
      sort: 'newest',
      text: ({ moved_at }) => formatDayAndTime(moved_at),
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ created_by_name }) => created_by_name,
    },
    {
      id: 'lines',
      label: messages.stock.contents,
      text: ({ lines }) =>
        lines.map((line) => `${line.name}: ${describeSizes(line)}`).join('; '),
      hasOwnLine: true,
    },
    {
      id: 'quantity',
      label: texts.quantity,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
      isSigned: true,
    },
  ],
})
