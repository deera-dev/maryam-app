import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PiecesGroup } from '@/shared/stock/pieces-group'
import { readTypedPieces } from '@/shared/stock/typed-pieces'
import { Button } from '@/shared/ui/button'
import type { BatchItem } from './batch-requests'
import { colorLines, groupByModel } from './describe-batch'

const texts = messages.finishingBatch
const group = 'items'

type ReceivedPiecesProps = {
  items: BatchItem[]
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function ReceivedPieces({ items, value, error, onChange }: ReceivedPiecesProps) {
  const typed = readTypedPieces(value)[group] ?? {}
  const write = (next: Record<string, string>) =>
    onChange(JSON.stringify({ [group]: next }))
  const everything = Object.fromEntries(
    items.map(({ id, quantity }) => [id, String(quantity)]),
  )

  return (
    <div className="flex w-full min-w-0 flex-col items-start gap-5">
      <p>{texts.receiveHint}</p>
      <Button variant="outline" onClick={() => write(everything)}>
        {texts.allMatch}
      </Button>
      {groupByModel(items).map(({ id: modelId, code, items: own }) => (
        <section
          key={modelId}
          aria-label={code}
          className="flex w-full min-w-0 flex-col gap-4 border-t pt-5"
        >
          <h2 className="title break-words text-2xl">{code}</h2>
          {colorLines(own).map(({ name, sizes }) => (
            <PiecesGroup
              key={name}
              name={name}
              sizes={sizes.map(({ id, name: size, quantity }) => ({
                id,
                name: size,
                hint: texts.handedAmount.replace('{amount}', formatNumber(quantity)),
              }))}
              typed={typed}
              onChange={write}
            />
          ))}
        </section>
      ))}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
