import { useParams } from '@tanstack/react-router'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { a4Landscape, splitPages } from '@/shared/print/paper'
import { PrintPage } from '@/shared/print/print-page'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { readPayday } from './payday'
import { payrollReaders } from './payroll-roles'
import { RecapSheet } from './recap-sheet'
import { useWeekPrint, WeekPrintState } from './use-week-print'
import { addUp, levelRows } from './week-recap'

const texts = messages.payrollPrint
const workersPerPage = 13

export function RecapPage() {
  return (
    <RoleOnly title={texts.recap} roles={payrollReaders}>
      <Recap />
    </RoleOnly>
  )
}

function Recap() {
  const params = useParams({ strict: false })
  const payday = readPayday(params.payday)
  const week = useWeekPrint(payday)
  const back = (
    <BackLink to="/payroll/$payday" params={{ payday }}>
      {formatDay(payday)}
    </BackLink>
  )

  if (!week.data) return <WeekPrintState week={week} />
  const { lines, days } = week.data
  if (lines.length === 0) {
    return <ScreenMessage title={texts.recap} body={messages.payroll.empty} back={back} />
  }
  const pages = splitPages(
    lines.map((line) => ({ line, levels: levelRows(days, line) })),
    workersPerPage,
  )
  return (
    <PrintPage
      title={texts.recap}
      hint={texts.recapPaper}
      printLabel={texts.print}
      paper={a4Landscape}
      back={back}
    >
      {pages.map((rows, page) => (
        <RecapSheet
          key={rows[0]?.line.id}
          payday={payday}
          rows={rows}
          offset={page * workersPerPage}
          totals={page === pages.length - 1 ? addUp(lines) : null}
        />
      ))}
    </PrintPage>
  )
}
