import { messages } from '@/shared/messages'
import { a4Portrait, PaperSheet } from '@/shared/print/paper'
import { PrintHeading } from '@/shared/print/print-heading'
import { GuidePicture } from './guide-picture'
import type { Guide } from './guides'
import { MarkedText } from './marked-text'

export const guidesPerSheet = 4

type GuideSheetProps = { guides: Guide[]; title: string; page: string }

export function GuideSheet({ guides, title, page }: GuideSheetProps) {
  return (
    <PaperSheet
      paper={a4Portrait}
      label={`${title} ${page}`}
      className="gap-[3mm] p-[8mm] text-[3mm] leading-[1.3]"
    >
      <PrintHeading title={title} detail={page} />
      <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-x-[6mm] gap-y-[4mm]">
        {guides.map((guide) => (
          <PrintedGuide key={guide.id} guide={guide} />
        ))}
      </div>
    </PaperSheet>
  )
}

function PrintedGuide({ guide }: { guide: Guide }) {
  const { id, title, steps, questions } = guide
  return (
    <section
      data-printed-guide={id}
      className="flex min-h-0 flex-col gap-[2mm] overflow-hidden border-current border-t-[0.2mm] pt-[2mm]"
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
      <dl aria-label={messages.guide.questions} className="flex flex-col gap-[0.5mm]">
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
