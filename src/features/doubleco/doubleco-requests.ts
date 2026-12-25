import type { AppClient } from '@/lib/supabase'
import type { messages } from '@/shared/messages'
import type { OldData } from './read-export'

type Texts = (typeof messages)['doubleco']

export type MoveResult = {
  problems: { kind: keyof Texts['problem']; name: string }[]
  moved: Record<keyof Texts['moved'], number> | null
  left_behind: Record<keyof Texts['left'], number> | null
}

export async function moveDoubleco(
  client: AppClient,
  move: { brand_id: string; data: OldData; keep: boolean },
): Promise<MoveResult> {
  const { data } = await client.rpc('move_doubleco', move).throwOnError()
  return data as unknown as MoveResult
}
