import type { ReactNode } from 'react'
import { cn } from '@/shared/cn'
import { formatDay, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { PrintHeading } from '@/shared/print/print-heading'
import type { WorkOrder } from '@/shared/work-orders/work-order-queries'

const texts = messages.workOrder

type WorkOrderSheetProps = { order: WorkOrder; photo: string | null }

export function WorkOrderSheet({ order, photo }: WorkOrderSheetProps) {
  const combinations = order.combinations.map(({ name }) => name).join(', ')
  const sizes = order.sizes.map(({ name }) => name).join(' · ')
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[3mm] p-[6mm]">
      <PrintHeading
        title={texts.title}
        detail={`${formatDay(order.ordered_on)} · ${messages.productModel.period} ${order.period_name}`}
      />
      <p
        className={cn(
          'truncate text-center font-extrabold leading-none tracking-tight',
          order.code.length > 10 ? 'text-[10mm]' : 'text-[13mm]',
        )}
      >
        {order.code}
      </p>
      <dl className="grid grid-cols-2 gap-x-[4mm] gap-y-[1.8mm]">
        <Fact label={messages.cutter.title}>{order.cutter_name}</Fact>
        <Fact label={texts.pattern}>{order.pattern_code ?? '-'}</Fact>
        <Fact label={messages.cutting.mainFabric}>{order.main_fabric_name}</Fact>
        <Fact label={texts.combination}>{combinations || '-'}</Fact>
        <Fact label={messages.size.title} isWide>
          {sizes}
        </Fact>
      </dl>
      <div className="flex min-h-0 flex-1 gap-[3mm]">
        <div className="flex w-[48mm] shrink-0 items-center justify-center overflow-hidden border-[0.2mm] border-current">
          {photo ? (
            <img
              src={photo}
              alt={texts.photo}
              className="size-full object-contain object-center"
            />
          ) : (
            <p className="px-[3mm] text-center text-[3mm]">{texts.noPhoto}</p>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[2.5mm]">
          <SampleNote changeNote={order.change_note} />
          {order.note ? (
            <div className="min-h-0">
              <p className="text-[2.6mm]">{texts.note}</p>
              <p className="line-clamp-5 whitespace-pre-line break-words font-semibold text-[3.2mm] leading-snug">
                {order.note}
              </p>
            </div>
          ) : null}
        </div>
      </div>
      <p className="border-current border-t-[0.1mm] pt-[1.5mm] text-[2.6mm]">
        {texts.printedOn.replace('{date}', formatDay(today()))}
      </p>
    </div>
  )
}

function SampleNote({ changeNote }: { changeNote: string | null }) {
  return (
    <div
      className={cn(
        'border-[0.6mm] border-current p-[2mm]',
        changeNote ? 'text-paper-changed' : 'text-paper-same',
      )}
    >
      <p className="font-extrabold text-[4mm] leading-tight">
        {changeNote ? texts.changed : texts.unchanged}
      </p>
      <p className="mt-[1mm] line-clamp-6 whitespace-pre-line break-words font-semibold text-[3.2mm] leading-snug">
        {changeNote ?? texts.followSample}
      </p>
    </div>
  )
}

type FactProps = { label: string; isWide?: boolean; children: ReactNode }

function Fact({ label, isWide = false, children }: FactProps) {
  return (
    <div className={cn('min-w-0', isWide && 'col-span-2')}>
      <dt className="text-[2.6mm] leading-tight">{label}</dt>
      <dd className="line-clamp-2 break-words font-bold text-[4mm] leading-tight">
        {children}
      </dd>
    </div>
  )
}
