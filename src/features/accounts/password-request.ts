import { useState } from 'react'
import { z } from 'zod'
import { callFunction } from '@/lib/call-function'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import type { AppClient } from '@/lib/supabase'

const ticketKey = 'maryam-password-request'
const ticketRules = z.object({
  username: z.string(),
  token: z.string(),
  code: z.string(),
})
const statusRules = z.object({
  status: z.enum(['waiting', 'approved', 'rejected', 'used', 'expired']),
})

export type Ticket = z.infer<typeof ticketRules>

const name = 'forgot-password'

export async function askForPassword(
  client: AppClient,
  username: string,
): Promise<Ticket> {
  const answer = await callFunction(client, name, { step: 'ask', username })
  return ticketRules.parse({ ...answer, username })
}

export async function checkPasswordRequest(client: AppClient, token: string) {
  const answer = await callFunction(client, name, { step: 'check', token })
  return statusRules.parse(answer).status
}

export function finishPasswordRequest(
  client: AppClient,
  token: string,
  password: string,
) {
  return callFunction(client, name, { step: 'finish', token, password })
}

function readTicket() {
  try {
    const kept = JSON.parse(readFromDevice(ticketKey) ?? 'null')
    return ticketRules.safeParse(kept).data ?? null
  } catch {
    return null
  }
}

export function useTicket() {
  const [ticket, setTicket] = useState(readTicket)

  function changeTicket(next: Ticket | null) {
    keepOnDevice(ticketKey, next && JSON.stringify(next))
    setTicket(next)
  }
  return [ticket, changeTicket] as const
}
