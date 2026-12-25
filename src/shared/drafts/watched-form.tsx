import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { WatchedBar } from './draft-bar'
import { continueDraft } from './draft-content'
import type { DraftFormProps, ReopenForm } from './draft-form'
import type { DraftContent, DraftServer, OpenedDraft } from './draft-server'
import { FormBody } from './form-body'

const lookAgainAfter = 10_000

type WatchedFormProps<Values extends DraftContent, Output> = DraftFormProps<
  Values,
  Output
> & {
  server: DraftServer
  latest: Values
  draft: OpenedDraft
  onReopen: ReopenForm
}

export function WatchedForm<Values extends DraftContent, Output>({
  server,
  latest,
  draft,
  onReopen,
  rules,
  isWide,
  children,
}: WatchedFormProps<Values, Output>) {
  const watched = useQuery({
    queryKey: ['draft-watched', draft.id],
    queryFn: () => server.open('watch', draft.id),
    initialData: draft,
    staleTime: lookAgainAfter,
    gcTime: 0,
    refetchInterval: lookAgainAfter,
  })
  const shown = watched.data
  const form = useForm<Values, unknown, Output>({
    resolver: zodResolver(rules),
    values: continueDraft(latest, shown ?? draft).values,
  })

  useEffect(() => {
    if (shown === null) onReopen('edit')
  }, [shown, onReopen])

  return (
    <FormBody
      disabled
      isWide={isWide}
      bar={
        <WatchedBar
          draft={shown ?? draft}
          onTakeOver={() => onReopen('take_over', draft.id)}
        />
      }
    >
      {children(form)}
    </FormBody>
  )
}
