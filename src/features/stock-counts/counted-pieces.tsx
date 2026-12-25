import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { RetryMessage } from '@/shared/retry-message'
import { groupByColor } from '@/shared/stock/group-by-color'
import { PiecesGroup } from '@/shared/stock/pieces-group'
import { listModelItems } from '@/shared/stock/stock-queries'
import { readTypedPieces } from '@/shared/stock/typed-pieces'
import { Button } from '@/shared/ui/button'
import { writeCounted } from './counted-rules'

const texts = messages.stockCount

type CountedPiecesProps = {
  modelId: string
  value: string
  error: string | undefined
  onChange: (value: string) => void
}

export function CountedPieces({ modelId, value, error, onChange }: CountedPiecesProps) {
  const client = useClient()
  const items = useQuery({
    queryKey: ['stock', 'items', modelId],
    queryFn: () => listModelItems(client, modelId),
  })
  const typed = readTypedPieces(value).items ?? {}
  const write = (next: Record<string, string>) => onChange(writeCounted(next))

  if (items.isError && !items.data) {
    return <RetryMessage error={items.error} onRetry={() => items.refetch()} />
  }
  if (!items.data) return <Loading />
  if (items.data.length === 0) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p>{texts.neverOpened}</p>
        <Button asChild variant="outline">
          <Link to="/stock/openings/new" search={{ model: modelId }}>
            {messages.openingStock.add}
          </Link>
        </Button>
      </div>
    )
  }

  const blank = items.data.filter(({ id }) => !typed[id]?.trim())
  return (
    <section
      aria-labelledby="counted-pieces"
      className="flex w-full min-w-0 flex-col gap-4 border-t pt-5"
    >
      <h2 id="counted-pieces" className="title text-2xl">
        {messages.openingStock.pieces}
      </h2>
      <p className="text-muted-foreground">{texts.piecesHint}</p>
      {groupByColor(items.data).map(({ id, name, sizes }) => (
        <PiecesGroup
          key={id}
          name={name}
          sizes={sizes.map((size) => ({ id: size.itemId, name: size.name }))}
          typed={typed}
          onChange={write}
        />
      ))}
      {blank.length > 0 ? (
        <Button
          variant="outline"
          className="self-start"
          onClick={() =>
            write({ ...typed, ...Object.fromEntries(blank.map(({ id }) => [id, '0'])) })
          }
        >
          {texts.fillZero}
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  )
}
