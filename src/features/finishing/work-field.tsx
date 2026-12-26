import { Link } from '@tanstack/react-router'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { Button } from '@/shared/ui/button'
import { SelectField } from '@/shared/ui/select-field'
import type { FinishingModel, FinishingModelTask } from './model-requests'
import { TaskWork } from './task-work'
import { newLine, readWorkLines, type WorkLine } from './typed-work'
import { useWorkerChoices } from './use-work-filters'

const texts = messages.finishingWork

type WorkFieldProps = {
  model: FinishingModel
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function WorkField({ model, value, error, onChange }: WorkFieldProps) {
  const workers = useWorkerChoices()
  const { brand } = useCurrentStaff()
  const lines = readWorkLines(value)
  const write = (next: WorkLine[]) => onChange(JSON.stringify(next))
  const leftOf = ({ done }: FinishingModelTask) => model.arrived - done
  const open = model.tasks.filter((task) => leftOf(task) > 0)
  const paid = open.filter(({ rate }) => rate !== null)
  const unpaid = open.filter(({ rate }) => rate === null)

  if (!workers.data) {
    return workers.isError ? (
      <RetryMessage error={workers.error} onRetry={() => workers.refetch()} />
    ) : (
      <Loading />
    )
  }
  const chosen = new Set(lines.map(({ worker }) => worker))
  const choices = [
    { value: '', label: texts.nobody },
    ...workers.data.filter((worker) => worker.can_work || chosen.has(worker.value)),
  ]
  if (choices.length === 1) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p>{texts.noWorkers}</p>
        {managesBrand(brand) ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/workers">{messages.worker.title}</Link>
          </Button>
        ) : null}
      </div>
    )
  }

  const doneBy = paid.map((task) => {
    const own = lines.filter((line) => line.task === task.id)
    return own.length === 1 ? own[0]?.worker : undefined
  })
  const everyoneIs = new Set(doneBy).size === 1 ? (doneBy[0] ?? '') : ''

  function giveAllTo(worker: string) {
    write(
      paid.map((task) => ({
        ...newLine(task.id),
        worker,
        quantity: String(leftOf(task)),
      })),
    )
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {open.length === 0 ? (
        <p>{model.tasks.length ? texts.allDone : messages.finishingTask.empty}</p>
      ) : null}
      {paid.length > 1 ? (
        <SelectField
          label={texts.everything}
          choices={[{ value: '', label: messages.form.choose }, ...choices.slice(1)]}
          value={everyoneIs}
          onChange={({ target }) => target.value && giveAllTo(target.value)}
        />
      ) : null}
      {paid.map((task) => (
        <TaskWork
          key={task.id}
          task={task}
          arrived={model.arrived}
          lines={lines.filter((line) => line.task === task.id)}
          workers={choices}
          onChange={(own) =>
            write([...lines.filter((line) => line.task !== task.id), ...own])
          }
        />
      ))}
      <UnpaidTasks tasks={unpaid} canFill={managesBrand(brand)} />
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

type UnpaidTasksProps = { tasks: FinishingModelTask[]; canFill: boolean }

function UnpaidTasks({ tasks, canFill }: UnpaidTasksProps) {
  if (tasks.length === 0) return null
  return (
    <div className="flex flex-col items-start gap-2 border-t pt-4">
      <p className="break-words font-bold">{tasks.map(({ name }) => name).join(', ')}</p>
      <p className="text-muted-foreground">{texts.noRate}</p>
      {canFill ? (
        <Button asChild variant="outline" size="sm">
          <Link to="/settings/finishing-rates">{texts.fillRate}</Link>
        </Button>
      ) : null}
    </div>
  )
}
