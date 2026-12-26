import { z } from 'zod'
import { requiredChoice } from '@/shared/form-rules'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { countPieces } from '@/shared/stock/typed-pieces'

const texts = messages.finishingWork

const workLine = z.object({
  id: z.string(),
  task: z.string(),
  worker: z.string(),
  quantity: z.string(),
})
export type WorkLine = z.infer<typeof workLine>

export function readWorkLines(content: string): WorkLine[] {
  try {
    return z.array(workLine).parse(JSON.parse(content))
  } catch {
    return []
  }
}

export function newLine(task: string, id = `${task}:first`): WorkLine {
  return { id, task, worker: '', quantity: '' }
}

export function addWork(lines: WorkLine[]) {
  return lines.reduce((sum, { quantity }) => sum + (countPieces(quantity) || 0), 0)
}

export const workRules = z.object({
  product_model_id: requiredChoice,
  lines: z
    .string()
    .transform((content) =>
      readWorkLines(content)
        .filter(({ worker, quantity }) => worker || quantity.trim())
        .map(({ task, worker, quantity }) => ({
          finishing_task_id: task,
          worker_id: worker,
          quantity: countPieces(quantity),
        })),
    )
    .refine((lines) => lines.length > 0, texts.checkWork)
    .refine(
      (lines) => lines.every(({ worker_id, quantity }) => worker_id && quantity > 0),
      texts.checkLine,
    ),
  worked_on: z
    .string()
    .refine((day) => day !== '' && day <= today(), messages.error.checkFinishingDay),
  note: z.string().trim().max(500, messages.check.tooLong),
})
