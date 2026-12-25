import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerField } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { listMakers, type MakerRow } from './maker-requests'

const texts = messages.sewingCard

type MakerFieldProps = {
  label?: string
  hint?: string | undefined
  chosen: string | null
  error?: string | undefined
  onPick: (maker: MakerRow) => void
}

export function MakerField(props: MakerFieldProps) {
  const { label = texts.maker, hint, chosen, error, onPick } = props
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <PickerField
      name="pick-maker"
      label={label}
      hint={hint}
      title={texts.pickMaker}
      searchLabel={messages.worker.search}
      chosen={chosen}
      error={error}
      queryKey={['workers', brand.id, 'makers']}
      loadPage={(page) => listMakers(client, brand.id, page)}
      onPick={onPick}
    >
      {(row) => (
        <>
          <span className="break-words font-bold">
            {describeMaker(row.code, row.name)}
          </span>
          {row.sewing_workshop_id ? (
            <span className="text-muted-foreground">{messages.workshop.title}</span>
          ) : null}
        </>
      )}
    </PickerField>
  )
}

export function describeMaker(code: string | null, name: string | null) {
  return code && name ? `${code} · ${name}` : texts.noMaker
}
