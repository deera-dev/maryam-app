export function readDraftSearch(search: Record<string, unknown>): { draft?: string } {
  return typeof search.draft === 'string' ? { draft: search.draft } : {}
}
