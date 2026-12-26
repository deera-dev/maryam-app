import { Link } from '@tanstack/react-router'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import { type StockLine, StockLines } from '@/shared/stock/stock-lines'
import { Button } from '@/shared/ui/button'
import { finishingStaff } from './finishing-roles'
import type { FinishingItem, FinishingModel } from './model-requests'

const texts = messages.finishing
const counts = Object.entries(texts.counts) as [keyof typeof texts.counts, string][]

function linesLeft(items: FinishingItem[]): StockLine[] {
  const left = items.filter(({ remaining }) => remaining > 0)
  const names = [...new Set(left.map(({ color_name }) => color_name))]
  return names.map((name) => {
    const own = left.filter(({ color_name }) => color_name === name)
    return {
      name,
      quantity: own.reduce((sum, { remaining }) => sum + remaining, 0),
      sizes: own.map(({ id, size_name, remaining }) => ({
        id,
        name: size_name,
        quantity: remaining,
      })),
    }
  })
}

export function ModelProgress({ model }: { model: FinishingModel }) {
  const { brand } = useCurrentStaff()
  const colors = linesLeft(model.items)
  const search = { model: model.id }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <dl className="panel grid grid-cols-2 gap-x-4 gap-y-3 p-4 sm:grid-cols-3">
        {counts.map(([id, label]) => (
          <div key={id}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-bold text-2xl">{formatNumber(model[id])}</dd>
          </div>
        ))}
      </dl>
      {holdsRole(brand, finishingStaff) && model.arrived > 0 ? (
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/finishing/work/new" search={search}>
              {messages.finishingWork.add}
            </Link>
          </Button>
          {model.remaining > 0 ? (
            <>
              <Button asChild variant="outline">
                <Link to="/finishing/batches/new" search={search}>
                  {messages.finishingBatch.add}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/finishing/defects/new" search={search}>
                  {messages.finishingDefect.add}
                </Link>
              </Button>
            </>
          ) : null}
        </div>
      ) : null}
      <TaskProgress model={model} />
      {colors.length > 0 ? <StockLines label={texts.colors} lines={colors} /> : null}
    </div>
  )
}

function TaskProgress({ model: { tasks, arrived } }: { model: FinishingModel }) {
  if (tasks.length === 0) return null
  return (
    <section className="flex flex-col gap-2">
      <h2 className="title text-2xl">{texts.tasks}</h2>
      <ul aria-label={texts.tasks} className="panel px-4">
        {tasks.map(({ id, name, done }) => (
          <li key={id} className="flex flex-col gap-2 border-b py-3.5 last:border-b-0">
            <span className="flex justify-between gap-4">
              <span className="min-w-0 break-words font-bold">{name}</span>
              <span className="shrink-0">
                {texts.progress
                  .replace('{done}', formatNumber(done))
                  .replace('{all}', formatNumber(arrived))}
              </span>
            </span>
            <progress
              aria-label={texts.progressLabel.replace('{name}', name)}
              value={done}
              max={Math.max(arrived, 1)}
              className="h-2 w-full appearance-none overflow-hidden rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-wash [&::-webkit-progress-value]:bg-primary"
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
