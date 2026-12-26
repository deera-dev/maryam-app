import { useQuery } from '@tanstack/react-query'
import { Pencil, X } from 'lucide-react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { formatNumber, formatRupiah } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { formatPieces } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { Sheet } from '@/shared/ui/sheet'
import { PickForm } from './pick-form'
import { getSellableModel } from './sellable-queries'
import { countPieces, lineWorth, putLine, type SoldLine } from './sold-lines'

const texts = messages.selling

type SoldLineListProps = {
  locationId: string
  lines: SoldLine[]
  onChange: (lines: SoldLine[]) => void
}

export function SoldLineList({ locationId, lines, onChange }: SoldLineListProps) {
  if (lines.length === 0) return <p>{texts.noLines}</p>
  return (
    <ul aria-label={texts.picked} className="panel overflow-hidden px-4">
      {lines.map((line) => {
        const name = `${line.code} ${line.size_name}`
        return (
          <li
            key={line.id}
            className="flex flex-col gap-1 border-b py-3.5 last:border-b-0"
          >
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 break-words font-bold text-lg leading-tight tracking-tight">
                {name}
              </span>
              <span className="shrink-0 font-bold text-lg">
                {formatRupiah(lineWorth(line))}
              </span>
            </span>
            <span>{describeAmount(line)}</span>
            <span className="break-words text-muted-foreground">
              {describeColors(line)}
            </span>
            <span className="flex flex-wrap gap-2 pt-1">
              <Sheet
                name={`change:${line.id}`}
                title={name}
                trigger={
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={texts.changeLine.replace('{name}', () => name)}
                  >
                    <Pencil aria-hidden className="size-4.5" />
                    {texts.change}
                  </Button>
                }
              >
                {(close) => (
                  <ChangeLine
                    line={line}
                    locationId={locationId}
                    lines={lines}
                    onPick={(next) => {
                      close()
                      onChange(
                        next.id === line.id
                          ? putLine(lines, next)
                          : putLine(
                              lines.filter(({ id }) => id !== line.id),
                              next,
                            ),
                      )
                    }}
                  />
                )}
              </Sheet>
              <Button
                variant="outline"
                size="sm"
                aria-label={texts.removeLine.replace('{name}', () => name)}
                onClick={() => onChange(lines.filter(({ id }) => id !== line.id))}
              >
                <X aria-hidden className="size-5" />
                {texts.remove}
              </Button>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function describeAmount(line: SoldLine) {
  const pieces = formatPieces(countPieces([line]))
  const sets = texts.sets.replace('{amount}', formatNumber(line.items[0]?.quantity ?? 0))
  return texts.times
    .replace('{amount}', line.unit === 'color_set' ? `${sets}, ${pieces}` : pieces)
    .replace('{price}', formatRupiah(Number(line.price)))
}

function describeColors({ unit, items }: SoldLine) {
  return items
    .map(({ name, quantity }) =>
      unit === 'color_set' ? name : `${name}: ${formatNumber(quantity)}`,
    )
    .join(', ')
}

type ChangeLineProps = {
  line: SoldLine
  locationId: string
  lines: SoldLine[]
  onPick: (line: SoldLine) => void
}

function ChangeLine({ line, locationId, lines, onPick }: ChangeLineProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const model = useQuery({
    queryKey: ['stock', 'sellable', brand.id, locationId, 'model', line.model_id],
    queryFn: () =>
      getSellableModel(
        client,
        { brandId: brand.id, locationId },
        { id: line.model_id, code: line.code },
      ),
  })
  if (model.isError && !model.data) {
    return <RetryMessage error={model.error} onRetry={() => model.refetch()} />
  }
  if (model.data === undefined) return <Loading />
  if (model.data === null) return <p>{texts.gone}</p>
  return (
    <PickForm
      model={model.data}
      start={{ sizeId: line.size_id, unit: line.unit }}
      lines={lines}
      replaces={line.id}
      onPick={onPick}
    />
  )
}
