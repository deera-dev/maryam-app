import { z } from 'zod'
import { messages } from '@/shared/messages'
import type { SummaryPart } from './summary-requests'

const texts = messages.dailySummary
const parts = Object.keys(texts.parts) as SummaryPart[]

export function readParts(content: string) {
  return parts.filter((part) => content.split(',').includes(part))
}

export const summaryRules = z.object({
  send_time: z.string(),
  parts: z
    .string()
    .transform(readParts)
    .refine((chosen) => chosen.length > 0, texts.checkParts),
})

const halfHours = Array.from({ length: 48 }, (_, index) => {
  const hour = String(Math.floor(index / 2)).padStart(2, '0')
  const minute = index % 2 === 0 ? '00' : '30'
  return { value: `${hour}:${minute}`, label: `${hour}.${minute}` }
})

export const timeChoices = [{ value: '', label: texts.off }, ...halfHours]
