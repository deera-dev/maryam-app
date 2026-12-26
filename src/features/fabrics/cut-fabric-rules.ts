import { z } from 'zod'
import { messages } from '@/shared/messages'
import { readCutFabrics } from './cut-fabric-rows'
import type { CutFabricContext } from './unfilled-models'

const texts = messages.entryTable
const cutFabricFields = z.object({ rows: z.string().min(1, texts.empty) })

export type CutFabricInput = z.input<typeof cutFabricFields>

export function cutFabricRules(known: CutFabricContext) {
  return cutFabricFields.transform(({ rows }, context) => {
    const { problems, cuts } = readCutFabrics(rows, known)
    const wrongRows = Object.keys(problems).length
    if (wrongRows > 0 || cuts.length === 0) {
      context.addIssue({
        code: 'custom',
        path: ['rows'],
        message: wrongRows
          ? texts.check.replace('{amount}', String(wrongRows))
          : messages.cutFabric.nothingFilled,
      })
    }
    return { cuts }
  })
}

export type CutFabricOutput = z.output<ReturnType<typeof cutFabricRules>>
