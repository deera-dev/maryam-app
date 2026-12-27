import { type ReactNode, useId } from 'react'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'

const texts = messages.costForm

type PartSectionProps = {
  title: string
  hint: string
  amount: number | null
  isMissing: boolean
  children: ReactNode
}

export function PartSection({
  title,
  hint,
  amount,
  isMissing,
  children,
}: PartSectionProps) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="panel flex flex-col gap-4 px-5 py-5">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 id={id} className="title text-2xl">
            {title}
          </h2>
          <p className="font-bold text-lg">
            {amount ? (
              formatRupiah(amount)
            ) : (
              <span className="text-muted-foreground">
                {isMissing ? texts.empty : texts.none}
              </span>
            )}
          </p>
        </div>
        <p className="text-muted-foreground">{hint}</p>
      </div>
      {children}
    </section>
  )
}
