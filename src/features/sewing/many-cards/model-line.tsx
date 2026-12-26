import { Link } from '@tanstack/react-router'
import { X } from 'lucide-react'
import { cn } from '@/shared/cn'
import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { CardLine, TypedModel } from './typed-models'

const texts = messages.manyCards
const levels = messages.printCards.levels

const cellClasses =
  'h-14 min-w-0 rounded-control border-[1.5px] border-field-border bg-card px-2 text-center font-bold text-lg outline-none placeholder:font-medium placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/40 aria-invalid:border-destructive'

type ModelLineProps = {
  line: CardLine
  showsMissing: boolean
  onChange: (values: Partial<TypedModel>) => void
  onRemove: () => void
}

function describeLine({ left, cards }: CardLine) {
  const pieces = messages.cutting.pieces.replace('{amount}', formatNumber(left))
  if (cards.length === 0) return pieces
  return `${pieces}, ${texts.cards.replace('{amount}', formatNumber(cards.length))}`
}

export function ModelLine({ line, showsMissing, onChange, onRemove }: ModelLineProps) {
  const { typed, model, level, cards } = line
  const named = (text: string) => text.replace('{code}', model.code)
  const isMissing = showsMissing && cards.length > 0 && level === ''

  return (
    <li
      aria-label={model.code}
      className="flex flex-wrap items-center gap-1.5 border-b py-3 pr-1.5 pl-4 last:border-b-0"
    >
      <span className="flex min-w-0 flex-1 basis-24 flex-col">
        <Link
          to="/sewing/$modelId/new"
          params={{ modelId: model.id }}
          aria-label={named(texts.special)}
          className="press -mt-4 flex min-h-11 items-end break-words rounded-control font-bold text-lg text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
        >
          {model.code}
        </Link>
        <span className="text-muted-foreground leading-tight">{describeLine(line)}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {model.wage_level ? (
          <span
            title={messages.wageRate.levels[model.wage_level]}
            className="flex h-14 w-17 items-center justify-center font-bold text-lg"
          >
            <span className="sr-only">{messages.wageRate.level}</span>
            {levels[model.wage_level]}
          </span>
        ) : (
          <select
            aria-label={named(texts.levelOf)}
            aria-invalid={isMissing}
            className={cn(
              cellClasses,
              'w-17 appearance-none',
              level === '' && 'font-medium text-base text-muted-foreground',
            )}
            value={level}
            onChange={({ target }) => onChange({ level: target.value })}
          >
            <option value="">{texts.level}</option>
            {Object.entries(levels).map(([value, letter]) => (
              <option key={value} value={value}>
                {letter}
              </option>
            ))}
          </select>
        )}
        <input
          aria-label={named(texts.perCardOf)}
          className={cn(cellClasses, 'w-16')}
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          placeholder={texts.perCard}
          value={typed.perCard}
          onChange={({ target }) => onChange({ perCard: target.value })}
        />
        <button
          type="button"
          aria-label={named(texts.remove)}
          className="press flex size-11 shrink-0 items-center justify-center rounded-full outline-none hover:bg-wash focus-visible:ring-[3px] focus-visible:ring-primary/50"
          onClick={onRemove}
        >
          <X aria-hidden className="size-5" />
        </button>
      </span>
    </li>
  )
}
