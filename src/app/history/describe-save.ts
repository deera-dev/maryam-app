import { formatDay } from '@/shared/format'
import { describeEntry } from '@/shared/history/describe-history'
import { messages } from '@/shared/messages'
import { describeDraft, draftPlace } from './describe-draft'
import { type FoundPlace, placeOf } from './history-places'
import type { Save, SavedEntry } from './history-requests'
import { allHistoryTables } from './history-tables'

const texts = messages.historyList

type Told = Pick<Save, 'entries' | 'names' | 'reason'>
export type Change = { id: number; lines: string[] }

const identities: Record<string, string[]> = {
  cutting_results: ['fabric_colorway_id', 'size_id'],
  fabric_usages: ['fabric_lot_id'],
  sewing_card_items: ['cutting_result_id'],
  delivery_note_items: ['product_item_id'],
  finishing_batch_items: ['product_item_id'],
  stock_count_items: ['product_item_id'],
}

const isDraft = ({ source_table }: SavedEntry) => source_table === 'form_drafts'

function subjectOf(entry: SavedEntry, names: Record<string, string>, mainName: string) {
  const { name } = placeOf(entry, names)
  const known = (identities[entry.source_table] ?? []).map(
    (column) => names[String(entry.first_data?.[column])],
  )
  return [!mainName.startsWith(name) && name, ...known].filter(Boolean).join(' ')
}

function describeChange(
  entry: SavedEntry,
  names: Record<string, string>,
  mainName: string,
) {
  const lines = describeEntry({ ...entry, names }, allHistoryTables)
  const isWhole = !entry.before_data || !entry.after_data
  const [first, ...facts] = lines
  const told =
    isWhole && first ? [[first, facts.join(' · ')].filter(Boolean).join(': ')] : lines
  const subject = subjectOf(entry, names, mainName)
  return subject ? told.map((line) => `${subject}, ${line}`) : told
}

export function describeEntries(
  { entries, names, reason }: Told,
  mainName: string,
): Change[] {
  return entries
    .map((entry) => ({
      id: entry.id,
      lines: isDraft(entry)
        ? describeDraft(entry, names, reason)
        : describeChange(entry, names, mainName),
    }))
    .filter(({ lines }) => lines.length > 0)
}

export function describeSave(save: Save): FoundPlace & { changes: Change[] } {
  const [first] = save.entries
  if (!first) {
    return { title: texts.otherData, name: '', page: null, changes: [] }
  }
  if (isDraft(first)) {
    return { ...draftPlace(first), changes: describeEntries(save, '') }
  }
  const place = placeOf(first, save.names)
  const isOneOfMany = save.entries.some(
    (entry) =>
      entry.source_table === first.source_table &&
      placeOf(entry, save.names).name !== place.name,
  )
  if (!isOneOfMany) return { ...place, changes: describeEntries(save, place.name) }
  const name = texts.andOthers.replace('{name}', place.name)
  return { ...place, name, changes: describeEntries(save, name) }
}

export function titleOf({ title, name }: Pick<FoundPlace, 'title' | 'name'>) {
  return [title, name].filter(Boolean).join(' ')
}

export function reasonOf({ entries, reason }: Save) {
  return entries.some(isDraft) ? null : reason
}

export function describePermission({
  permission_granted_by: giver,
  permission_granted_at: givenAt,
}: Save) {
  if (!giver) return null
  return givenAt
    ? texts.givenOn.replace('{name}', giver).replace('{date}', formatDay(givenAt))
    : texts.giverIs.replace('{name}', giver)
}
