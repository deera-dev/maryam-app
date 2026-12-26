import { formatDay } from '@/shared/format'
import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import { joinFacts, type ListTable } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { formatPieces } from '@/shared/stock/stock-lines'
import { DefectActions, DefectStatusBadge } from './defect-actions'
import type { DefectSort, FinishingDefect } from './defect-requests'

const texts = messages.finishingDefect

function nameItem({ color_name, size_name }: FinishingDefect) {
  return `${color_name}, ${size_name}`
}

type DefectRowProps = { defect: FinishingDefect; namesModel: boolean }

export function DefectRow({ defect, namesModel }: DefectRowProps) {
  const { returned_on, void_reason } = defect
  return (
    <div className="flex flex-col items-start gap-2 py-4">
      <div className="flex w-full items-start justify-between gap-3">
        <span className="min-w-0 break-words font-bold text-lg">
          {joinFacts([namesModel && defect.model_code, nameItem(defect)])}
        </span>
        <span className="title shrink-0 text-xl">{formatPieces(defect.quantity)}</span>
      </div>
      <span className="break-words">
        {joinFacts([defect.reason_name, defect.card_number, defect.maker_name])}
      </span>
      <span className="break-words text-muted-foreground">
        {joinFacts([
          formatDay(defect.found_on),
          returned_on && texts.returnedOn.replace('{date}', formatDay(returned_on)),
          defect.recorded_by_name,
          defect.note,
        ])}
      </span>
      <DefectStatusBadge status={defect.status} />
      {void_reason ? (
        <span className="break-words text-muted-foreground">
          {messages.history.reason.replace('{reason}', void_reason)}
        </span>
      ) : null}
      <DefectActions defect={defect} />
    </div>
  )
}

export const defectTable: ListTable<FinishingDefect, DefectSort> = {
  label: messages.cutting.code,
  sort: 'code',
  name: ({ model_code }) => model_code,
  badge: ({ status }) => <DefectStatusBadge status={status} />,
  page: ({ product_model_id }) => ({
    to: '/finishing/$modelId',
    params: { modelId: product_model_id },
  }),
  action: (defect) => <DefectActions defect={defect} />,
  columns: [
    colorColumn({ text: ({ color_name }) => color_name, sort: 'color' }),
    sizeColumn({ text: ({ size_name }) => size_name, sort: 'size' }),
    {
      id: 'reason',
      label: messages.inspection.reason,
      text: ({ reason_name }) => reason_name,
      hasOwnLine: true,
    },
    {
      id: 'day',
      label: texts.day,
      sort: 'newest',
      text: ({ found_on }) => formatDay(found_on),
    },
    {
      id: 'card',
      label: texts.card,
      text: ({ card_number, maker_name }) => joinFacts([card_number, maker_name]),
    },
    {
      id: 'recorder',
      label: messages.supplyUsage.recordedBy,
      text: ({ recorded_by_name }) => recorded_by_name,
    },
    { id: 'note', label: messages.purchase.noteShort, text: ({ note }) => note },
    {
      id: 'void-reason',
      label: messages.payAdjustment.voidReason,
      text: ({ void_reason }) => void_reason,
      isNamed: true,
    },
    {
      id: 'quantity',
      label: messages.sewingCard.pieces,
      sort: 'quantity',
      amount: ({ quantity }) => quantity,
    },
  ],
}
