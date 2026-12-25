import { z } from 'zod'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.stock

export const lineRules = z.array(
  z.object({
    name: z.string(),
    quantity: z.number(),
    sizes: z.array(z.object({ id: z.string(), name: z.string(), quantity: z.number() })),
  }),
)
export type StockLine = z.infer<typeof lineRules>[number]

export function formatPieces(quantity: number) {
  return messages.cutting.pieces.replace('{amount}', formatNumber(quantity))
}

export function formatSets(count: number) {
  return count > 0 ? texts.sets.replace('{amount}', formatNumber(count)) : texts.noSets
}

export function describeSizes({ sizes }: Pick<StockLine, 'sizes'>) {
  return sizes
    .map(({ name, quantity }) => `${name} ${formatNumber(Math.abs(quantity))}`)
    .join(' · ')
}

type StockLinesProps = { label: string; lines: StockLine[] }

export function StockLines({ label, lines }: StockLinesProps) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="title text-2xl">{label}</h2>
      <ul aria-label={label} className="panel overflow-hidden px-4">
        {lines.map((line) => (
          <li
            key={line.name}
            className="flex flex-col gap-1 border-b py-3 last:border-b-0"
          >
            <span className="flex flex-wrap justify-between gap-x-4 font-bold">
              <span className="min-w-0 break-words">{line.name}</span>
              <span>{formatPieces(Math.abs(line.quantity))}</span>
            </span>
            <span className="break-words text-muted-foreground">
              {describeSizes(line)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
