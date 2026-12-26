import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { type DefaultValues, type Path, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { describeError } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { FormError } from '@/shared/ui/form-error'
import { ConflictNote, ContinuedBar } from './draft-bar'
import { continueDraft, mergeChanges } from './draft-content'
import type { DraftFormProps, ReopenForm } from './draft-form'
import type { DraftContent, DraftServer, OpenedDraft } from './draft-server'
import { findDuplicate } from './find-duplicate'
import { FormBody } from './form-body'
import { SaveBar } from './save-bar'
import { useAfterSave } from './use-after-save'
import { describeStatus, useDraftKeeper } from './use-draft-keeper'
import { useShownProblem } from './use-shown-problem'

type EditedFormProps<Values extends DraftContent, Output> = DraftFormProps<
  Values,
  Output
> & {
  server: DraftServer
  editingKey: string
  latest: Values
  draft: OpenedDraft | null
  onReopen: ReopenForm
}

export function EditedForm<Values extends DraftContent, Output>(
  props: EditedFormProps<Values, Output>,
) {
  const { target, server, editingKey, latest, draft, rules, labels, describe } = props
  const { load, save, onReopen, children, isNew = target.recordId === null } = props
  const afterSave = useAfterSave({
    isNew,
    onSaved: props.onSaved,
  })
  const { keeper, status } = useDraftKeeper(server, draft, latest)
  const [start] = useState(() => continueDraft(latest, draft, isNew))
  const [known, setKnown] = useState(latest)
  const [conflicts, setConflicts] = useState(start.conflicts)
  const form = useForm<Values, unknown, Output>({
    resolver: zodResolver(rules),
    defaultValues: start.values as DefaultValues<Values>,
  })

  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: ({ values }) => keeper.change({ ...values }),
      }),
    [form, keeper],
  )

  useEffect(() => {
    if (status === 'taken') {
      toast(messages.draft.takenOver)
      onReopen('watch', keeper.id)
    }
    if (status === 'gone') {
      toast(messages.draft.gone)
      onReopen('edit')
    }
  }, [status, keeper, onReopen])

  async function mergeLatest() {
    if (isNew) return { clean: true }
    const newest = await load()
    const merged = mergeChanges(known, form.getValues(), newest)
    setKnown(newest)
    setConflicts(merged.conflicts)
    for (const field of Object.keys(newest)) {
      form.setValue(field as Path<Values>, merged.values[field] as never)
    }
    return { clean: merged.conflicts.length === 0 }
  }

  const submit = useMutation({
    networkMode: 'always',
    mutationFn: async () => {
      const key = await keeper.settle()
      const { clean } = await mergeLatest()
      if (!clean) return null
      const typed = form.getValues()
      const values = await rules.parseAsync(typed)
      await save(values, key.draft_id ? { ...key, editing_key: editingKey } : {})
      return typed
    },
    onSuccess: async (saved) => {
      if (!saved) return
      keeper.finish()
      await afterSave(props.describeSaved?.(saved))
      onReopen('edit')
    },
    onError: (error) => {
      const duplicate = findDuplicate(error, props.duplicate)
      if (duplicate) {
        form.setError(
          duplicate.field as unknown as Path<Values>,
          { message: duplicate.message },
          { shouldFocus: true },
        )
      }
    },
  })

  const discard = useMutation({
    networkMode: 'always',
    mutationFn: () => keeper.discard(),
    onSuccess: () => {
      const typed = { ...form.getValues() }
      onReopen('edit')
      toast(messages.draft.discarded, {
        action: {
          label: messages.draft.undo,
          onClick: () => {
            const draftId = crypto.randomUUID()
            server
              .start(draftId, typed, known)
              .then(() => onReopen('edit', draftId))
              .catch((error) => toast(describeError(error)))
          },
        },
      })
    },
  })

  const shown = useShownProblem(form.formState.submitCount, submit.error)
  const isDuplicate = findDuplicate(submit.error, props.duplicate) !== undefined
  return (
    <FormBody
      ref={shown}
      onSubmit={form.handleSubmit(() => submit.mutate())}
      isWide={props.isWide}
      disabled={submit.isPending || discard.isPending}
      bar={
        <>
          {draft ? (
            <ContinuedBar draft={draft} onDiscard={() => discard.mutate()} />
          ) : null}
          <ConflictNote
            fields={conflicts.map((field) => ({
              label: labels[field],
              latest: describe?.[field]?.(known[field] ?? '') ?? known[field] ?? '',
            }))}
          />
        </>
      }
    >
      {children(form)}
      <FormError error={isDuplicate ? null : (submit.error ?? discard.error)} />
      {props.bar ? (
        props.bar(form, submit.isPending)
      ) : (
        <SaveBar total={props.total?.(form)} pending={submit.isPending} />
      )}
      <p role="status" className="min-h-6 text-muted-foreground">
        {describeStatus(status)}
      </p>
    </FormBody>
  )
}
