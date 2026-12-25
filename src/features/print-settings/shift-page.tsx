import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { usePrintShifts } from '@/shared/print/print-shifts'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenHeader } from '@/shared/screen-header'
import { shiftingStaff } from './printing-roles'
import { ShiftForm } from './shift-form'

const texts = messages.printing

export function ShiftPage() {
  return (
    <RoleOnly title={texts.shift} roles={shiftingStaff}>
      <Shifting />
    </RoleOnly>
  )
}

function Shifting() {
  const shifts = usePrintShifts()
  if (shifts.data === undefined) {
    return shifts.isError ? (
      <RetryPage error={shifts.error} onRetry={() => shifts.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return (
    <>
      <div className="pb-6 print:hidden">
        <ScreenHeader
          title={texts.shift}
          back={<BackLink to="/settings/printing">{texts.title}</BackLink>}
        >
          <p className="max-w-xl">{texts.shiftAbout}</p>
        </ScreenHeader>
      </div>
      <ShiftForm shifts={shifts.data} />
    </>
  )
}
