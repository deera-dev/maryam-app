import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useCallback, useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import type { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { waitForLeaving } from './draft-keeper'
import {
  connectDraft,
  type DraftContent,
  type DraftMode,
  type DraftTarget,
} from './draft-server'
import { EditedForm } from './edited-form'
import { WatchedForm } from './watched-form'

export type DraftKey = { draft_id?: string; editing_key?: string }

export type DuplicateField<Values> = {
  field: keyof Values & string
  message: string
  constraint?: string
}

export type DraftFormProps<Values extends DraftContent, Output> = {
  target: DraftTarget
  draftId?: string | undefined
  isNew?: boolean
  rules: z.ZodType<Output, Values>
  labels: Record<keyof Values & string, string>
  load: () => Promise<Values>
  save: (values: Output, draft: DraftKey) => Promise<unknown>
  onSaved: () => unknown
  describeSaved?: (typed: Values) => string
  duplicate?: DuplicateField<Values> | DuplicateField<Values>[]
  describe?: Partial<Record<keyof Values & string, (value: string) => string>>
  isWide?: boolean
  total?: (form: UseFormReturn<Values, unknown, Output>) => ReactNode
  bar?: (form: UseFormReturn<Values, unknown, Output>, pending: boolean) => ReactNode
  children: (form: UseFormReturn<Values, unknown, Output>) => ReactNode
}

export type ReopenForm = (mode: DraftMode, draftId?: string) => void
type Round = { number: number; mode: DraftMode; draftId: string | undefined }

export function DraftForm<Values extends DraftContent, Output>(
  props: DraftFormProps<Values, Output>,
) {
  const { brandId, formName, recordId } = props.target
  return (
    <OpenedForm key={[brandId, formName, recordId, props.draftId].join()} {...props} />
  )
}

function OpenedForm<Values extends DraftContent, Output>(
  props: DraftFormProps<Values, Output>,
) {
  const { target, load } = props
  const client = useClient()
  const [editingKey] = useState(() => crypto.randomUUID())
  const [server] = useState(() => connectDraft(client, target, editingKey))
  const [round, setRound] = useState<Round>({
    number: 0,
    mode: 'edit',
    draftId: props.draftId,
  })

  const opened = useQuery({
    queryKey: ['draft', editingKey, round],
    queryFn: async () => {
      await waitForLeaving()
      const [latest, draft] = await Promise.all([
        load(),
        server.open(round.mode, round.draftId),
      ])
      if (round.draftId && !draft) toast(messages.draft.gone)
      return { latest, draft }
    },
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: 0,
    networkMode: 'always',
    refetchOnReconnect: false,
    refetchOnWindowFocus: false,
  })

  const reopen = useCallback<ReopenForm>(
    (mode, draftId) =>
      setRound((current) => ({ number: current.number + 1, mode, draftId })),
    [],
  )

  if (opened.isError) {
    return <RetryMessage error={opened.error} onRetry={() => opened.refetch()} />
  }
  if (!opened.data) return <Loading />

  const { latest, draft } = opened.data
  if (draft && !draft.canEdit) {
    return (
      <WatchedForm
        {...props}
        key={round.number}
        server={server}
        latest={latest}
        draft={draft}
        onReopen={reopen}
      />
    )
  }
  return (
    <EditedForm
      {...props}
      key={round.number}
      server={server}
      editingKey={editingKey}
      latest={latest}
      draft={draft}
      onReopen={reopen}
    />
  )
}
