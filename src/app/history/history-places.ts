import type { RowPage } from '@/shared/list/list-table'
import { messages } from '@/shared/messages'
import { recordPlaces } from '../search/record-places'
import type { SavedEntry } from './history-requests'
import {
  oldDebtPlace,
  openingPlace,
  type Place,
  type RecordKey,
  salaryPlace,
  tablePlaces,
} from './table-places'

type Names = Record<string, string>
const kinds = messages.search.kinds

export type FoundPlace = { title: string; name: string; page: RowPage | null }

export function placeOf(entry: SavedEntry, names: Names): FoundPlace {
  const place = placeFor(entry)
  const id = idOf(entry, place.key ?? 'record_id')
  const named =
    place.key === 'salary_staff_id' ? (entry.parent_id ?? entry.record_id) : id
  const person = place.isForPerson && names[entry.parent_id ?? '']
  const name = joinWith(', ', [names[named ?? ''] ?? entry.document_number, person])
  const isGone = entry.action === 'delete' && !place.key
  const link = place.kind && id ? recordPlaces[place.kind].link(id) : null
  const page = place.page ?? link
  return {
    title: place.title ?? (place.kind ? kinds[place.kind].title : ''),
    name,
    page:
      isGone || !page
        ? null
        : { ...page, ...(place.isSearched ? { search: { q: name } } : {}) },
  }
}

function idOf(entry: SavedEntry, key: RecordKey) {
  if (key !== 'salary_payment_id') return entry[key]
  const id = (entry.after_data ?? entry.before_data)?.[key]
  return typeof id === 'string' ? id : null
}

function joinWith(mark: string, words: (string | null | false | undefined)[]) {
  return words.filter(Boolean).join(mark)
}

function placeFor(entry: SavedEntry): Place {
  const place = tablePlaces[entry.source_table] ?? {
    title: messages.historyList.otherData,
  }
  const { payment, source_type } = { ...entry.first_data, ...entry.after_data }
  if (entry.source_table === 'purchases' && payment === 'opening') return openingPlace
  if (entry.source_table === 'payables' && source_type === null) return oldDebtPlace
  return entry.salary_staff_id && entry.source_table === 'cash_advance_movements'
    ? salaryPlace
    : place
}
