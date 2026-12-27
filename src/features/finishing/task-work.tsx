import { formatNumber, formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import { countPieces } from '@/shared/stock/typed-pieces'
import { Button } from '@/shared/ui/button'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { FinishingModelTask } from './model-requests'
import { addWork, newLine, type WorkLine } from './typed-work'

const texts = messages.finishingWork

type TaskWorkProps = {
  task: FinishingModelTask
  arrived: number
  lines: WorkLine[]
  workers: { value: string; label: string }[]
  onChange: (lines: WorkLine[]) => void
}

export function TaskWork({ task, arrived, lines, workers, onChange }: TaskWorkProps) {
  const left = arrived - task.done
  const shown = lines.length > 0 ? lines : [newLine(task.id)]
  const isTooMany = addWork(shown) > left
  const leftFor = (line: WorkLine) =>
    Math.max(left - addWork(shown.filter((other) => other !== line)), 0)
  const replace = (line: WorkLine, changes: Partial<WorkLine>) =>
    onChange(shown.map((other) => (other === line ? { ...line, ...changes } : other)))

  function giveTo(line: WorkLine, worker: string) {
    if (!worker) return onChange(shown.filter((other) => other !== line))
    const rest = leftFor(line)
    replace(line, { worker, quantity: line.quantity || (rest ? String(rest) : '') })
  }

  return (
    <fieldset className="flex w-full min-w-0 flex-col gap-3 border-t pt-4">
      <legend className="sr-only">{task.name}</legend>
      <div>
        <p aria-hidden className="title break-words text-xl">
          {task.name}
        </p>
        <p className="break-words text-muted-foreground">
          {texts.left
            .replace('{left}', formatNumber(left))
            .replace('{all}', formatNumber(arrived))
            .replace('{rate}', formatRupiah(task.rate ?? 0))}
        </p>
      </div>
      {shown.map((line) => (
        <div
          key={line.id}
          className="grid grid-cols-[minmax(0,1fr)_6rem] items-start gap-3"
        >
          <SelectField
            label={texts.worker}
            choices={workers}
            value={line.worker}
            onChange={({ target }) => giveTo(line, target.value)}
          />
          <FormField
            label={messages.sewingCard.pieces}
            inputMode="numeric"
            autoComplete="off"
            error={
              isTooMany && countPieces(line.quantity) > 0
                ? texts.onlyLeft.replace('{amount}', formatNumber(leftFor(line)))
                : undefined
            }
            value={line.quantity}
            onChange={({ target }) => replace(line, { quantity: target.value })}
          />
        </div>
      ))}
      {shown.every(({ worker }) => worker) ? (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          aria-label={texts.shareOf.replace('{name}', task.name)}
          onClick={() => onChange([...shown, newLine(task.id, crypto.randomUUID())])}
        >
          {texts.share}
        </Button>
      ) : null}
    </fieldset>
  )
}
