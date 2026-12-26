import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { CostLine } from './fixed-cost-requests'

const texts = messages.fixedCost

type Group = { id: string; title: string; total: string; lines: CostLine[] }

function groupLines(lines: CostLine[]) {
  const groups = new Map<string, Group>()
  for (const line of lines) {
    const id = line.location_id ?? 'production'
    const store = line.location_name ?? ''
    const group = groups.get(id) ?? {
      id,
      title: line.location_id ? store : texts.production,
      total: line.location_id
        ? texts.addedInStore.replace('{store}', store)
        : texts.addedToProduction,
      lines: [],
    }
    group.lines.push(line)
    groups.set(id, group)
  }
  return [...groups.values()].sort(
    (one, other) => Number(other.id === 'production') - Number(one.id === 'production'),
  )
}

function describeYear({ yearly_total, yearly_pieces }: CostLine) {
  if (yearly_total === null || yearly_pieces === null) return null
  return texts.yearly
    .replace('{total}', formatRupiah(yearly_total))
    .replace('{pieces}', formatNumber(yearly_pieces))
}

export function CostLines({ lines }: { lines: CostLine[] }) {
  return groupLines(lines).map((group) => (
    <section key={group.id} aria-label={group.title} className="flex flex-col gap-2">
      <h2 className="title text-2xl">{group.title}</h2>
      <dl className="panel px-4">
        {group.lines.map((line) => (
          <div
            key={line.id}
            className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-3"
          >
            <dt className="min-w-0 break-words">{line.name}</dt>
            <dd className="font-bold">{formatRupiah(line.amount)}</dd>
            {line.yearly_total === null ? null : (
              <dd className="w-full text-muted-foreground">{describeYear(line)}</dd>
            )}
          </div>
        ))}
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 py-3 font-bold">
          <dt className="min-w-0 break-words">{group.total}</dt>
          <dd>
            {formatRupiah(group.lines.reduce((total, { amount }) => total + amount, 0))}
          </dd>
        </div>
      </dl>
    </section>
  ))
}
