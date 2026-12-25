import { z } from 'zod'
import { messages } from '@/shared/messages'
import { filledPieces } from '@/shared/stock/typed-pieces'
import { readReasons } from '@/shared/stock/typed-reasons'

type SentItem = { id: string; sent: number }
type ReceivedLine = {
  product_item_id: string
  quantity: number
  reason: string | null
  note: string | null
}

export const receivedGroup = 'items'

export function readReceived(content: string) {
  return new Map(filledPieces(content).map(({ size, quantity }) => [size, quantity]))
}

export function receiveRules(items: SentItem[]) {
  return z
    .object({ received: z.string(), reasons: z.string() })
    .transform((typed, context): ReceivedLine[] => {
      const received = readReceived(typed.received)
      const reasons = readReasons(typed.reasons)
      const refuse = (field: 'received' | 'reasons', message: string) =>
        context.addIssue({ code: 'custom', path: [field], message })

      const lines = items.map(({ id, sent }) => {
        const quantity = received.get(id) ?? Number.NaN
        const differs = quantity !== sent
        return {
          product_item_id: id,
          quantity,
          reason: (differs && reasons[id]?.reason) || null,
          note: (differs && reasons[id]?.note.trim()) || null,
          differs,
        }
      })
      if (lines.some(({ quantity }) => Number.isNaN(quantity))) {
        refuse('received', messages.delivery.checkReceived)
      } else if (lines.some(({ differs, reason }) => differs && !reason)) {
        refuse('reasons', messages.stockDifference.checkReason)
      } else if (lines.some(({ reason, note }) => reason === 'other' && !note)) {
        refuse('reasons', messages.stockDifference.checkNote)
      }
      return lines.map(({ differs: _differs, ...line }) => line)
    })
}
