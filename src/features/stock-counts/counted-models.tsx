import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { formatNumber } from '@/shared/format'
import { colorColumn, sizeColumn } from '@/shared/list/goods-columns'
import type { ListTable } from '@/shared/list/list-table'
import { RecordTable } from '@/shared/list/record-table'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import {
  type CountedItem,
  type CountedModel,
  removeCountedModel,
  type StockCount,
} from './count-requests'

const texts = messages.stockCount

export const differs = ({ counted, recorded }: CountedItem) => counted !== recorded

export function describeItem({ color_name, size_name }: CountedItem) {
  return `${color_name}, ${size_name}`
}

export function describeAmounts({ recorded, counted }: CountedItem) {
  return texts.amounts
    .replace('{recorded}', formatNumber(recorded))
    .replace('{counted}', formatNumber(counted))
}

function describeReason({ reason, reason_note }: CountedItem) {
  if (!reason) return null
  return reason_note ?? messages.stockDifference.reasons[reason]
}

type CountDifference = CountedItem & { code: string }

const differenceTable: ListTable<CountDifference, never> = {
  label: messages.cutting.code,
  name: ({ code }) => code,
  columns: [
    {
      id: 'reason',
      label: messages.salesReturn.reasonShort,
      text: describeReason,
      hasOwnLine: true,
    },
    colorColumn({ text: ({ color_name }) => color_name, isLong: true }),
    sizeColumn({ text: ({ size_name }) => size_name }),
    { id: 'recorded', label: texts.recordedPieces, amount: ({ recorded }) => recorded },
    { id: 'counted', label: texts.countedPieces, amount: ({ counted }) => counted },
  ],
}

export function CountDifferences({ models }: Pick<StockCount, 'models'>) {
  const differences = models.flatMap(({ code, items }) =>
    items.filter(differs).map((item) => ({ ...item, code })),
  )
  if (differences.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="title text-2xl">{texts.difference}</h2>
      <RecordTable label={texts.difference} rows={differences} table={differenceTable} />
    </section>
  )
}

export function CountedModels({ stockCount }: { stockCount: StockCount }) {
  return (
    <ul aria-label={texts.countedModels} className="flex flex-col gap-3">
      {stockCount.models.map((model) => (
        <li key={model.id} className="panel flex flex-col gap-3 p-4">
          <ModelResult model={model} />
          {stockCount.can_count ? (
            <ModelActions countId={stockCount.id} model={model} />
          ) : null}
        </li>
      ))}
    </ul>
  )
}

function ModelResult({ model }: { model: CountedModel }) {
  return (
    <>
      <span className="flex flex-wrap justify-between gap-x-4">
        <span className="min-w-0 break-words font-bold text-lg">
          {[model.code, model.period_label].filter(Boolean).join(' · ')}
        </span>
        <span className="font-bold">{formatPieces(model.counted)}</span>
      </span>
      <span className="text-muted-foreground">
        {model.difference > 0
          ? texts.differs.replace('{pieces}', formatPieces(model.difference))
          : texts.same}
      </span>
    </>
  )
}

function ModelActions({ countId, model }: { countId: string; model: CountedModel }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const removing = useMutation({
    mutationFn: () => removeCountedModel(client, countId, model.id),
    onSettled: () => refreshRecords(queryClient),
  })
  return (
    <>
      <span className="flex flex-wrap gap-2">
        <Button asChild variant="outline" size="sm">
          <Link
            to="/stock/counts/models/new"
            search={{ count: countId, model: model.id }}
            aria-label={`${texts.recount} ${model.code}`}
          >
            {texts.recount}
          </Link>
        </Button>
        <Button
          variant="outline"
          size="sm"
          pending={removing.isPending}
          aria-label={`${texts.takeOut} ${model.code}`}
          onClick={() => removing.mutate()}
        >
          {texts.takeOut}
        </Button>
      </span>
      <FormError error={removing.error} />
    </>
  )
}
