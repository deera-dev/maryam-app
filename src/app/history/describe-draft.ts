import { messages } from '@/shared/messages'
import type { FoundPlace } from './history-places'
import type { SavedEntry } from './history-requests'

const texts = messages.historyList
const forms: Record<string, string> = messages.drafts.forms
const endings: Record<string, string> = texts.draftEndings

type Values = Record<string, unknown> | null

export function draftPlace({ form_name }: SavedEntry): FoundPlace {
  const form = forms[form_name ?? '']
  return {
    title: form ? texts.draftOf.replace('{form}', form) : messages.drafts.title,
    name: '',
    page: { to: '/account/drafts' },
  }
}

function changedFields(before: Values, after: Values, names: Record<string, string>) {
  const show = (value: unknown) =>
    names[String(value)] ?? (value ? String(value) : messages.history.empty)
  const isPlain = (value: unknown) =>
    !/^[[{]|^[0-9a-f]{8}-[0-9a-f]{4}-/.test(String(value ?? ''))
  return Object.keys(after ?? {}).flatMap((field) => {
    const values = [before?.[field], after?.[field]]
    const isReadable = values.every((value) => isPlain(value) || String(value) in names)
    return isReadable ? [values.map(show).join(' → ')] : []
  })
}

export function describeDraft(
  { action, before_data, after_data }: SavedEntry,
  names: Record<string, string>,
  reason: string | null,
) {
  if (action === 'create') return [texts.draftStarted]
  if (action === 'delete') return [endings[reason ?? ''] ?? texts.draftEnded]
  const editor = after_data?.editing_by
  if (typeof editor === 'string') {
    return [texts.draftTaken.replace('{name}', names[editor] ?? '')]
  }
  const fields = changedFields(before_data, after_data, names)
  return [[texts.draftFilled, fields.join(' · ')].filter(Boolean).join(': ')]
}
