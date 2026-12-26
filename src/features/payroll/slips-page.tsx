import { useParams, useSearch } from '@tanstack/react-router'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { a4Portrait, PaperSheet, splitPages } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { readPayday } from './payday'
import { payrollReaders } from './payroll-roles'
import { SlipPrint } from './slip-print'
import { useWeekPrint, WeekPrintState } from './use-week-print'
import { levelRows } from './week-recap'

const texts = messages.payrollPrint
const slipsPerPage = 4

export function SlipsPage() {
  return (
    <RoleOnly title={texts.slips} roles={payrollReaders}>
      <Slips />
    </RoleOnly>
  )
}

function Slips() {
  const params = useParams({ strict: false })
  const { slip }: { slip?: string } = useSearch({ strict: false })
  const payday = readPayday(params.payday)
  const week = useWeekPrint(payday)
  const back = slip ? (
    <BackLink to="/payroll/slips/$slipId" params={{ slipId: slip }}>
      {texts.slip}
    </BackLink>
  ) : (
    <BackLink to="/payroll/$payday" params={{ payday }}>
      {formatDay(payday)}
    </BackLink>
  )

  if (!week.data) return <WeekPrintState week={week} />
  const { lines, days, extras, cuts } = week.data
  const slips = lines.filter(
    ({ wage_payment_id: id }) => id !== null && (!slip || id === slip),
  )
  if (slips.length === 0) {
    return <ScreenMessage title={texts.slips} body={texts.noSlips} back={back} />
  }
  return (
    <PrintPage
      title={texts.slips}
      hint={texts.slipsPaper}
      printLabel={texts.print}
      paper={a4Portrait}
      back={back}
    >
      {splitPages(slips, slipsPerPage).map((page, index) => (
        <PaperSheet
          key={page[0]?.id}
          paper={a4Portrait}
          label={`${texts.slips} ${index + 1}`}
          className="block"
        >
          <div className="grid grid-cols-2 grid-rows-[148.5mm_148.5mm]">
            {page.map((line) => (
              <SlipPrint
                key={line.id}
                line={line}
                payday={payday}
                levels={levelRows(days, line).filter(({ pieces }) => pieces > 0)}
                cuts={cuts.filter(({ wage_payment_id: id }) => id === line.id)}
                extras={extras.filter(({ wage_payment_id: id }) => id === line.id)}
              />
            ))}
          </div>
        </PaperSheet>
      ))}
    </PrintPage>
  )
}
