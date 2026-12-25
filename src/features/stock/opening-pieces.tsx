import { useQuery } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { inUse, nameOf, useChoices } from '@/shared/records/use-choices'
import { useSizes } from '@/shared/records/use-sizes'
import { RetryMessage } from '@/shared/retry-message'
import { groupByColor } from '@/shared/stock/group-by-color'
import { PiecesGroup } from '@/shared/stock/pieces-group'
import { listModelItems } from '@/shared/stock/stock-queries'
import { readTypedPieces, type TypedPieces } from '@/shared/stock/typed-pieces'
import { SelectField } from '@/shared/ui/select-field'
import { colorKey } from './opening-rules'

const texts = messages.openingStock

type OpeningPiecesProps = {
  modelId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function OpeningPieces({ modelId, value, error, onChange }: OpeningPiecesProps) {
  const client = useClient()
  const items = useQuery({
    queryKey: ['stock', 'items', modelId],
    queryFn: () => listModelItems(client, modelId),
  })
  const typed = readTypedPieces(value)
  const write = (next: TypedPieces) => onChange(JSON.stringify(next))

  if (items.isError && !items.data) {
    return <RetryMessage error={items.error} onRetry={() => items.refetch()} />
  }
  if (!items.data) return <Loading />

  const cutColors = groupByColor(items.data.filter(({ colorway_id }) => colorway_id))
  return (
    <section
      aria-labelledby="opening-pieces"
      className="flex w-full min-w-0 flex-col gap-4 border-t pt-5"
    >
      <h2 id="opening-pieces" className="title text-2xl">
        {texts.pieces}
      </h2>
      <p className="text-muted-foreground">{texts.piecesHint}</p>
      {cutColors.map(({ id, name, sizes }) => {
        const key = colorKey('colorway_id', id)
        return (
          <PiecesGroup
            key={key}
            name={name}
            sizes={sizes}
            typed={typed[key] ?? {}}
            onChange={(next) => write({ ...typed, [key]: next })}
          />
        )
      })}
      {cutColors.length === 0 ? <FreeColors typed={typed} onChange={write} /> : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}

type FreeColorsProps = { typed: TypedPieces; onChange: (typed: TypedPieces) => void }

function FreeColors({ typed, onChange }: FreeColorsProps) {
  const colors = useChoices('colors')
  const sizes = useSizes()
  const chosen = Object.keys(typed)
  const left = inUse(colors.data).filter(
    ({ value }) => !chosen.includes(colorKey('color_id', value)),
  )

  return (
    <>
      {chosen.map((key) => (
        <PiecesGroup
          key={key}
          name={nameOf(colors.data, key.split(':')[1] ?? '')}
          sizes={sizes.data ?? []}
          typed={typed[key] ?? {}}
          onChange={(next) => onChange({ ...typed, [key]: next })}
          onRemove={() => {
            const { [key]: _removed, ...rest } = typed
            onChange(rest)
          }}
        />
      ))}
      <SelectField
        label={chosen.length === 0 ? messages.color.title : messages.fabric.addColor}
        choices={[{ value: '', label: messages.form.choose }, ...left]}
        value=""
        onChange={({ target }) =>
          target.value && onChange({ ...typed, [colorKey('color_id', target.value)]: {} })
        }
      />
    </>
  )
}
