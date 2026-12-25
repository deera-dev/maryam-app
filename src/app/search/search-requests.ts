import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'

export type SearchKind = Database['public']['Enums']['search_kind']
type FoundRow = Database['public']['Functions']['search_everything']['Returns'][number]
export type FoundRecord = Omit<FoundRow, 'code' | 'detail' | 'happened_on'> & {
  code: string | null
  detail: string | null
  happened_on: string | null
}

const kindWords = Object.fromEntries(
  Object.entries(messages.search.kinds).map(([kind, { words }]) => [kind, words]),
)

export const wholeKindSize = 100

export async function searchEverything(
  client: AppClient,
  brandId: string,
  search: string,
  only?: SearchKind,
): Promise<FoundRecord[]> {
  const { data } = await client
    .rpc('search_everything', {
      brand_id: brandId,
      search,
      kind_words: kindWords,
      ...(only ? { only_kind: only, page_size: wholeKindSize } : {}),
    })
    .throwOnError()
  return data
}

export type RecordGroup = { kind: SearchKind; total: number; records: FoundRecord[] }

const notInUse = 100

function closest(records: FoundRecord[]) {
  return Math.min(
    ...records.map(({ state, distance }) =>
      state === 'in_use' ? distance : distance + notInUse,
    ),
  )
}

export function groupByKind(found: FoundRecord[]): RecordGroup[] {
  const kinds = [...new Set(found.map(({ kind }) => kind))]
  return kinds
    .map((kind) => {
      const records = found.filter((record) => record.kind === kind)
      return { kind, records, total: records[0]?.total ?? 0 }
    })
    .sort((one, other) => closest(one.records) - closest(other.records))
}
