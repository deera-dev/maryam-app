import { holdsRole, managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { usePrintShifts } from '@/shared/print/print-shifts'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { PrinterFields } from './printer-fields'
import { printingStaff, shiftingStaff } from './printing-roles'
import { ShiftForm } from './shift-form'

const texts = messages.printing

export function PrintingPage() {
  return (
    <RoleOnly title={texts.title} roles={printingStaff}>
      <Printing />
    </RoleOnly>
  )
}

function Printing() {
  const { brand } = useCurrentStaff()
  const shifts = usePrintShifts()
  if (shifts.data === undefined) {
    return shifts.isError ? (
      <RetryPage error={shifts.error} onRetry={() => shifts.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return (
    <section className="flex flex-col gap-8 pb-6 print:gap-0 print:pb-0">
      <div className="flex flex-col gap-8 print:hidden">
        <ScreenHeader
          title={texts.title}
          back={
            managesBrand(brand) ? (
              <BackLink to="/settings">{messages.settings.title}</BackLink>
            ) : undefined
          }
        />
        <PrinterFields />
      </div>
      {holdsRole(brand, shiftingStaff) ? <ShiftForm shifts={shifts.data} /> : null}
    </section>
  )
}
