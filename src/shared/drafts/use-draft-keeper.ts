import { useEffect, useState, useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { messages } from '@/shared/messages'
import { createDraftKeeper, type DraftStatus } from './draft-keeper'
import type { DraftContent, DraftServer, OpenedDraft } from './draft-server'

export function describeStatus(status: DraftStatus) {
  if (status === 'offline') return messages.draft.offline
  if (status === 'refused') return messages.draft.notKept
  return status === 'saved' ? messages.draft.kept : null
}

export function useDraftKeeper(
  server: DraftServer,
  draft: OpenedDraft | null,
  latest: DraftContent,
) {
  const [keeper] = useState(() =>
    createDraftKeeper({
      server,
      draftId: draft?.id ?? null,
      original: draft?.original ?? latest,
      onLeft: (left) => toast(describeStatus(left)),
    }),
  )
  const status = useSyncExternalStore(keeper.subscribe, keeper.readStatus)

  useEffect(() => keeper.attach(), [keeper])

  return { keeper, status }
}
