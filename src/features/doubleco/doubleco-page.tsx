import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { FormField } from '@/shared/ui/form-field'
import { moveDoubleco } from './doubleco-requests'
import { MoveOutcome } from './move-result'
import { type OldData, readExport } from './read-export'
import { SamplePhotos } from './sample-photos'

const texts = messages.doubleco

export function DoublecoPage() {
  const { brand } = useCurrentStaff()
  if (!brand.is_owner) {
    return <ScreenMessage title={texts.title} body={messages.error.notAllowed} />
  }
  return (
    <section className="flex max-w-xl flex-col gap-5 pb-6">
      <ScreenHeader
        title={texts.title}
        back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
      />
      <SamplePhotos brandId={brand.id} />
      <p>{texts.body.replace('{brand}', brand.name)}</p>
      <MoveForm brandId={brand.id} />
    </section>
  )
}

function MoveForm({ brandId }: { brandId: string }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const [data, setData] = useState<OldData | null>(null)
  const [unreadable, setUnreadable] = useState<string>()
  const move = useMutation({
    mutationFn: (keep: boolean) =>
      moveDoubleco(client, { brand_id: brandId, data: data ?? {}, keep }),
    onSuccess: (_, keep) => (keep ? queryClient.invalidateQueries() : undefined),
  })
  const isClean = move.data?.problems.length === 0
  const isKept = isClean && move.variables === true

  async function choose(file: File | undefined) {
    move.reset()
    setData(null)
    setUnreadable(undefined)
    if (!file) return
    try {
      setData(readExport(await file.text()))
    } catch (error) {
      setUnreadable(error instanceof Error ? error.message : texts.unreadable)
    }
  }

  return (
    <>
      <FormField
        label={texts.file}
        hint={texts.fileHint}
        error={unreadable}
        type="file"
        accept=".csv,.json,.txt"
        disabled={move.isPending}
        onChange={({ target }) => choose(target.files?.[0])}
      />
      {data && !isKept ? (
        <Button
          variant={isClean ? 'outline' : undefined}
          pending={move.isPending}
          onClick={() => move.mutate(false)}
        >
          {texts.check}
        </Button>
      ) : null}
      <FormError error={move.error} />
      {isKept ? (
        <p role="status" className="title text-2xl">
          {texts.done}
        </p>
      ) : null}
      {move.data ? <MoveOutcome result={move.data} /> : null}
      {isClean && !isKept ? (
        <Button pending={move.isPending} onClick={() => move.mutate(true)}>
          {texts.move}
        </Button>
      ) : null}
    </>
  )
}
