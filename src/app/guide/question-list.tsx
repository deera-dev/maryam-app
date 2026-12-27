import { Link } from '@tanstack/react-router'
import { ChevronDown } from 'lucide-react'
import { useId } from 'react'
import { messages } from '@/shared/messages'
import type { GuideRole } from './daily-topics'
import type { GuideQuestion } from './find-guides'
import { MarkedText } from './marked-text'

type QuestionListProps = {
  title: string
  questions: GuideQuestion[]
  isOpen?: boolean
  role?: GuideRole | undefined
}

export function QuestionList(props: QuestionListProps) {
  const { title, questions, isOpen = false, role } = props
  const id = useId()
  if (questions.length === 0) return null
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="px-3 font-semibold text-muted-foreground">
        {title}
      </h2>
      <div className="panel px-4 *:last:border-b-0">
        {questions.map(({ id: key, guide, ask, answer }) => (
          <details key={key} open={isOpen} className="group border-b">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-lg py-2 font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1 break-words">
                <MarkedText text={ask} />
              </span>
              <ChevronDown
                aria-hidden
                className="size-5 shrink-0 text-muted-foreground group-open:rotate-180"
              />
            </summary>
            <div className="flex flex-col items-start gap-1 pb-3">
              <p className="break-words">
                <MarkedText text={answer} />
              </p>
              <Link
                to="/guide/$topicId"
                params={{ topicId: guide.id }}
                search={role ? { role } : {}}
                aria-label={`${messages.guide.title}: ${guide.title}`}
                className="press flex min-h-11 items-center rounded-lg font-semibold text-primary outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
              >
                {guide.title}
              </Link>
            </div>
          </details>
        ))}
      </div>
    </section>
  )
}
