import type { DraftContent, OpenedDraft } from './draft-server'

export function isSameContent(first: DraftContent, second: DraftContent) {
  return Object.keys({ ...first, ...second }).every(
    (field) => (first[field] ?? '') === (second[field] ?? ''),
  )
}

export function mergeChanges<Values extends DraftContent>(
  before: DraftContent,
  typed: DraftContent,
  latest: Values,
) {
  const conflicts: (keyof Values & string)[] = []
  const values: DraftContent = { ...latest }
  for (const field of Object.keys(latest) as (keyof Values & string)[]) {
    const mine = typed[field] ?? latest[field] ?? ''
    const known = before[field] ?? latest[field] ?? ''
    const theirs = latest[field] ?? ''
    if (mine === known) continue
    values[field] = mine
    if (known !== theirs && mine !== theirs) conflicts.push(field)
  }
  return { values: values as Values, conflicts }
}

export function continueDraft<Values extends DraftContent>(
  latest: Values,
  draft: OpenedDraft | null,
  isNew = false,
) {
  const merged = mergeChanges(draft?.original ?? latest, draft?.content ?? latest, latest)
  return isNew ? { ...merged, conflicts: [] } : merged
}
