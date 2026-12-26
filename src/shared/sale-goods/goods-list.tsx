import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.sale

type GoodsListProps = {
  goods: {
    id: string | number
    name: string
    worth: number
    amount: string
    facts: string[]
  }[]
}

export function GoodsList({ goods }: GoodsListProps) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="title text-2xl">{texts.goods}</h2>
      <ul aria-label={texts.goods} className="panel overflow-hidden px-4">
        {goods.map(({ id, name, worth, amount, facts }) => (
          <li key={id} className="flex flex-col gap-1 border-b py-3.5 last:border-b-0">
            <span className="flex items-baseline justify-between gap-3 font-bold text-lg">
              <span className="min-w-0 break-words">{name}</span>
              <span className="shrink-0">{formatRupiah(worth)}</span>
            </span>
            <span>{amount}</span>
            {facts.map((fact) => (
              <span key={fact} className="break-words text-muted-foreground">
                {fact}
              </span>
            ))}
          </li>
        ))}
      </ul>
    </section>
  )
}
