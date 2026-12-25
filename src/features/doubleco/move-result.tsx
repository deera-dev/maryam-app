import { formatNumber } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { MoveResult } from './doubleco-requests'

const texts = messages.doubleco
const shownNames = 12

function Counts<Name extends string>(props: {
  title: string
  names: Record<Name, string>
  counts: Record<Name, number>
}) {
  const { title, names, counts } = props
  return (
    <section className="panel flex flex-col gap-3 p-4">
      <h2 className="title text-2xl">{title}</h2>
      <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-2">
        {(Object.keys(names) as Name[]).map((name) => (
          <div key={name} className="contents">
            <dt>{names[name]}</dt>
            <dd className="text-right tabular-nums">{formatNumber(counts[name])}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Problems({ problems }: Pick<MoveResult, 'problems'>) {
  const kinds = problems.some(({ kind }) => kind === 'moved_before')
    ? (['moved_before'] as const)
    : [...new Set(problems.map(({ kind }) => kind))]
  return (
    <section className="flex flex-col gap-3" aria-label={texts.problems}>
      <h2 className="title text-2xl">{texts.problems}</h2>
      <ul className="flex flex-col gap-3">
        {kinds.map((kind) => {
          const names = problems.flatMap((found) =>
            found.kind === kind && found.name ? [found.name] : [],
          )
          const rest = names.length - shownNames
          return (
            <li key={kind} className="rounded-card bg-wash p-4">
              <p>{texts.problem[kind]}</p>
              <p className="text-muted-foreground break-words">
                {names.slice(0, shownNames).join(', ')}
                {rest > 0 ? ` ${texts.more.replace('{amount}', formatNumber(rest))}` : ''}
              </p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export function MoveOutcome({ result }: { result: MoveResult }) {
  if (result.problems.length > 0 || !result.moved || !result.left_behind) {
    return <Problems problems={result.problems} />
  }
  return (
    <div className="flex flex-col gap-4">
      <p>{texts.equal}</p>
      <Counts title={texts.moves} names={texts.moved} counts={result.moved} />
      <Counts title={texts.stays} names={texts.left} counts={result.left_behind} />
    </div>
  )
}
