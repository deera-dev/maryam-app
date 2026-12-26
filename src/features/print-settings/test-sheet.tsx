import { messages } from '@/shared/messages'
import { type Paper, PaperSheet } from '@/shared/print/paper'

const texts = messages.printing
const tickGap = 5

const ticks = (length: number) =>
  Array.from({ length: Math.floor(length / tickGap) }, (_, index) => index * tickGap)

const tickLength = (at: number) => (at % 10 === 0 ? '4mm' : '2mm')

export function TestSheet({ paper, name }: { paper: Paper; name: string }) {
  return (
    <PaperSheet paper={paper} label={texts.test}>
      <div className="relative h-full w-full">
        {ticks(paper.width).map((at) => (
          <span
            key={at}
            className="absolute top-0 border-current border-l-[0.2mm]"
            style={{ left: `${at}mm`, height: tickLength(at) }}
          />
        ))}
        {ticks(paper.height).map((at) => (
          <span
            key={at}
            className="absolute left-0 border-current border-t-[0.2mm]"
            style={{ top: `${at}mm`, width: tickLength(at) }}
          />
        ))}
        <div className="absolute inset-[10mm] flex flex-col items-center justify-center gap-[1mm] border-[0.3mm] border-current p-[2mm] text-center">
          <p className="font-bold text-[4mm]">{name}</p>
          <p className="text-[2.8mm]">
            {texts.paperSize
              .replace('{width}', String(paper.width))
              .replace('{height}', String(paper.height))}
          </p>
          <p className="text-[2.8mm]">{texts.testRule}</p>
        </div>
      </div>
    </PaperSheet>
  )
}
