import { z } from 'zod'
import { messages } from '@/shared/messages'
import type { TypedItem } from '../cost-requests'
import { readTypedCosts } from './typed-costs'

const highest = 100_000_000_000
const isOn = z.string().transform((typed) => typed === 'yes')

const typedRules = z.object({
  items: z.string().transform((content, context) => {
    const { problems, items } = readTypedCosts(content)
    const wrongRows = Object.keys(problems).length
    if (wrongRows > 0) {
      context.addIssue({
        code: 'custom',
        message: messages.costForm.check.replace('{amount}', String(wrongRows)),
      })
    }
    return items
  }),
  known_cost: z
    .string()
    .transform(Number)
    .refine((typed) => typed <= highest, messages.costForm.checkAmount)
    .transform((typed) => typed || null),
  without_supplies: isOn,
  without_finishing: isOn,
  note: z.string().trim().max(500, messages.check.tooLong),
})

type Unused = { without_supplies: boolean; without_finishing: boolean }

export function dropUnused<Costs extends Unused & { items: TypedItem[] }>(costs: Costs) {
  return {
    ...costs,
    items: costs.items.filter(
      ({ part }) =>
        !(part === 'supply' && costs.without_supplies) &&
        !(part === 'finishing' && costs.without_finishing),
    ),
  }
}

export const costRules = typedRules.transform(dropUnused)

export type CostsInput = z.input<typeof costRules>
export type CostsOutput = z.output<typeof costRules>
