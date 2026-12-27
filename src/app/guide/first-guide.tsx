import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useCurrentStaff } from '@/shared/current-staff'
import { useHints } from '@/shared/hints/use-hints'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { resultRowClasses } from '../search/result-group'
import { dailyTopicsOf } from './daily-topics'
import { useGuideBook } from './use-guide-book'

const texts = messages.guide

export function FirstGuide() {
  const { brand } = useCurrentStaff()
  const { isRead, markRead } = useHints()
  const topics = dailyTopicsOf(brand)
  if (isRead('firstGuide') || topics.length === 0) return null
  return <OpenFirstGuide topics={topics} onRead={() => markRead('firstGuide')} />
}

type OpenFirstGuideProps = { topics: string[]; onRead: () => void }

function OpenFirstGuide({ topics, onRead }: OpenFirstGuideProps) {
  const id = useId()
  const { brand } = useCurrentStaff()
  const guides = useGuideBook()?.dailyGuides(brand)

  return (
    <aside
      aria-labelledby={id}
      className="flex flex-col gap-1 rounded-card border-2 border-accent border-dashed bg-card p-2 lg:max-w-2xl"
    >
      <h2 id={id} className="px-3 pt-2 font-bold text-lg leading-tight">
        {messages.hints.texts.firstGuide}
      </h2>
      <ol aria-busy={!guides}>
        {topics.map((topic, place) => (
          <li key={topic}>
            <Link
              to="/guide/$topicId"
              params={{ topicId: topic }}
              className={resultRowClasses}
            >
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-wash font-bold text-primary"
              >
                {place + 1}
              </span>
              <span className="min-w-0 flex-1 break-words leading-tight">
                {guides?.find((guide) => guide.id === topic)?.title ?? '\u00a0'}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-2 pl-1">
        <Button asChild variant="link" size="sm">
          <Link to="/guide">{texts.all}</Link>
        </Button>
        <Button variant="outline" size="sm" onClick={onRead}>
          {messages.hints.gotIt}
        </Button>
      </div>
    </aside>
  )
}
