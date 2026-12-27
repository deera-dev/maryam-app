import { z } from 'zod'
import { messages } from '@/shared/messages'
import type { KnownWorkers } from './sheet-columns'
import { readWorkers } from './sheet-rows'

const texts = messages.entryTable
const sheetFields = z.object({ rows: z.string().min(1, texts.empty) })

export type WorkerSheetInput = z.input<typeof sheetFields>

export function workerSheetRules(workers: KnownWorkers) {
  return sheetFields.transform(({ rows }, context) => {
    const { problems, entered } = readWorkers(rows, workers)
    const wrongRows = Object.keys(problems).length
    if (wrongRows > 0 || entered.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : texts.empty,
      })
    }
    return { entered }
  })
}

export type WorkerSheetOutput = z.output<ReturnType<typeof workerSheetRules>>
