import type { Maker, SewingCard } from './card-requests'

export type KeptMaker = Maker & { code: string | null; name: string | null }

export const noMaker: KeptMaker = {
  worker_id: null,
  sewing_workshop_id: null,
  code: null,
  name: null,
}

export function makerOf(card: SewingCard): KeptMaker | null {
  const { worker_id, sewing_workshop_id, maker_code: code, maker_name: name } = card
  return code ? { worker_id, sewing_workshop_id, code, name } : null
}
