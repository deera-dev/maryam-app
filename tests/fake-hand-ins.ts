import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { openSewing } from './fake-sewing'

type Card = {
  id: string
  number: string
  model_code: string
  size_name: string
  maker_code: string | null
  maker_name: string | null
  status: string
  is_handed_in: boolean
  is_open: boolean
  remaining: number
}

const card = (place: string, changes: Partial<Card> = {}): Card => ({
  id: `card-${place}`,
  number: `KJ-2612-${place}`,
  model_code: 'W-001-WLF',
  size_name: 'Midi',
  maker_code: null,
  maker_name: null,
  status: 'at_sewer',
  is_handed_in: false,
  is_open: true,
  remaining: 12,
  ...changes,
})

const cards = [
  card('0001'),
  card('0002', { maker_code: '30', maker_name: 'Tuti' }),
  card('0003', { status: 'voided', is_open: false }),
  card('0004', { status: 'handed_in', is_handed_in: true, maker_code: '29' }),
  card('0005', { status: 'handed_in', is_handed_in: true, is_open: false, remaining: 0 }),
  card('0101', { model_code: 'W-002-WLF', maker_code: '29', maker_name: 'Sari' }),
  card('0103', { is_open: false }),
]

export const waitingCard = (place: string) => ({
  id: `card-${place}`,
  number: `KJ-2612-${place}`,
  model_code: 'W-003-WLF',
  size_name: 'Jumbo',
  maker_code: '29',
  maker_name: 'Sari',
  handed_in_on: '2026-12-24',
  remaining: 9,
  is_in_repair: false,
})

export function openHandIns(waiting = [waitingCard('0011'), waitingCard('0012')]) {
  const { server, user } = openSewing('/')
  Object.assign(server.state.answers, {
    'POST /rest/v1/rpc/find_cards_to_hand_in': ({
      number_end,
    }: {
      number_end: string
    }) => [cards.filter(({ number }) => number.endsWith(number_end))],
    'POST /rest/v1/rpc/record_hand_ins': ({ draft_id }: { draft_id?: string }) => {
      const { kept } = server.drafts
      kept.splice(0, kept.length, ...kept.filter(({ id }) => id !== draft_id))
      return [null, 204]
    },
    'POST /rest/v1/rpc/list_cards_to_inspect': () => [waiting],
  })
  user.history.push('/sewing/scan')
  return { server, user }
}

export async function typeNumber(user: UserEvent, text: string) {
  await user.type(await screen.findByLabelText('Nomor kartu'), `${text}{Enter}`)
}

export async function pickSewer(user: UserEvent) {
  await user.click(await screen.findByLabelText('Penjahit yang setor'))
  await user.click(await screen.findByRole('button', { name: '29 · Sari' }))
}

export const listedCard = async (place: string) =>
  within(await screen.findByRole('listitem', { name: `KJ-2612-${place}` }))
