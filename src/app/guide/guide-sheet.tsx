import { messages } from '@/shared/messages'
import { anchorOf, BookPage, type BookPageProps } from './book-page'
import { GuidePicture } from './guide-picture'
import type { Guide } from './guides'
import { MarkedText } from './marked-text'

type GuideSheetProps = Omit<BookPageProps, 'children'> & { guides: Guide[] }

export function GuideSheet({ guides, ...page }: GuideSheetProps) {
  return (
    <BookPage {...page}>
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-x-[6mm] gap-y-[2mm]">
        {guides.map((guide) => (
          <PrintedGuide key={guide.id} guide={guide} />
        ))}
      </div>
    </BookPage>
  )
}

function PrintedGuide({ guide }: { guide: Guide }) {
  const { id, title, steps, questions } = guide
  return (
    <section
      id={anchorOf(id)}
      data-printed-guide={id}
      className="flex min-h-0 flex-col gap-[1.5mm] overflow-hidden border-current border-t-[0.2mm] pt-[1.5mm]"
    >
      <h2 className="font-bold text-[4.2mm] leading-tight">{title}</h2>
      <div className="flex gap-[3mm]">
        <GuidePicture
          topic={id}
          title={title}
          className="h-[77.9mm] w-[36mm] shrink-0 rounded-[1.5mm] border-[0.2mm] border-current"
        />
        <ol className="flex min-w-0 flex-1 list-decimal flex-col gap-[1mm] pl-[4mm]">
          {steps.map((step) => (
            <li key={step}>
              <MarkedText text={step} />
            </li>
          ))}
        </ol>
      </div>
      <dl aria-label={messages.guide.questions} className="flex flex-col gap-[0.3mm]">
        {questions.map(([ask, answer]) => (
          <div key={ask}>
            <dt className="inline font-bold">
              <MarkedText text={ask} />{' '}
            </dt>
            <dd className="inline">
              <MarkedText text={answer} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
