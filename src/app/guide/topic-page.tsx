import { Link, useParams } from '@tanstack/react-router'
import { ArrowRight, Printer } from 'lucide-react'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { Button } from '@/shared/ui/button'
import { NotFoundPage } from '../pages'
import { GuideGroup } from './guide-group'
import { GuidePicture, pictureOf } from './guide-picture'
import { type Guide, openGuides, pageOfGuide } from './guides'
import { MarkedText } from './marked-text'
import { useGuideReader } from './use-guide-reader'

const texts = messages.guide

export function TopicPage() {
  const { topicId = '' }: { topicId?: string } = useParams({ strict: false })
  const { brand } = useGuideReader()
  const open = openGuides(brand)
  const guide = open.find(({ id }) => id === topicId)
  if (!guide) return <NotFoundPage />
  const others = open.filter(
    ({ id, section }) => id !== guide.id && section === guide.section,
  )
  return <OpenedGuide key={guide.id} guide={guide} others={others} />
}

function OpenLink({ guide }: { guide: Guide }) {
  const { brand } = useCurrentStaff()
  const page = pageOfGuide(guide, brand)
  if (!page) return null
  const { to, params, overlay } = page
  return (
    <Button asChild>
      <Link {...{ to, params }} {...(overlay ? { state: { overlay } } : {})}>
        {texts.open}
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </Button>
  )
}

function OpenedGuide({ guide, others }: { guide: Guide; others: Guide[] }) {
  const { role } = useGuideReader()
  const kept = role ? { role } : {}
  const { id, title, steps, questions, section } = guide
  return (
    <div className="flex flex-col gap-6 pb-6">
      <ScreenHeader
        title={title}
        isRecord
        back={
          <BackLink to="/guide" search={kept}>
            {texts.title}
          </BackLink>
        }
      />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem] md:items-start lg:gap-10">
        <div className="flex flex-col gap-6">
          <ol aria-label={texts.steps} className="panel flex flex-col gap-4 p-4">
            {steps.map((step, place) => (
              <li key={step} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-main font-bold text-on-main"
                >
                  {place + 1}
                </span>
                <span className="min-w-0 break-words pt-0.5">
                  <MarkedText text={step} />
                </span>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-3">
            <OpenLink guide={guide} />
            <Button asChild variant="outline">
              <Link to="/print/guide" search={{ ...kept, topic: id }}>
                <Printer aria-hidden className="size-5" />
                {texts.printOne}
              </Link>
            </Button>
          </div>
        </div>
        {pictureOf(id) ? (
          <figure className="flex flex-col items-center gap-2 md:row-span-2">
            <GuidePicture
              topic={id}
              title={title}
              className="h-auto w-full max-w-72 rounded-card border shadow-card"
            />
            <figcaption className="text-center text-muted-foreground text-sm">
              {texts.pictureNote}
            </figcaption>
          </figure>
        ) : null}
        <section aria-labelledby="guide-questions" className="flex flex-col gap-2">
          <h2 id="guide-questions" className="px-3 font-semibold text-muted-foreground">
            {texts.questions}
          </h2>
          <dl className="panel flex flex-col gap-4 p-4">
            {questions.map(([ask, answer]) => (
              <div key={ask} className="flex flex-col gap-0.5">
                <dt className="break-words font-bold">
                  <MarkedText text={ask} />
                </dt>
                <dd className="break-words">
                  <MarkedText text={answer} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <GuideGroup
        title={texts.more.replace('{section}', texts.sections[section])}
        guides={others}
        role={role}
      />
    </div>
  )
}
