import { Link } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { holdsRole, useCurrentStaff } from '@/shared/current-staff'
import { formatDay } from '@/shared/format'
import { messages } from '@/shared/messages'
import { RecordStamps } from '@/shared/records/record-stamps'
import { VoidRecord } from '@/shared/records/void-record'
import { Button } from '@/shared/ui/button'
import { PayBreakdown } from './pay-breakdown'
import { PayItems } from './pay-items'
import { PayWages } from './pay-wages'
import { type PayStatus, type Slip, undoPaid, voidSlip } from './payroll-requests'
import { payrollReaders, payrollStaff } from './payroll-roles'

const texts = messages.payroll

export function statusOf({ voided_at, paid_on }: Slip): PayStatus {
  if (voided_at) return 'voided'
  return paid_on ? 'paid' : 'unpaid'
}

export function SlipContent({ slip }: { slip: Slip }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const status = statusOf(slip)

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PayBreakdown amounts={slip} />
      <SlipAccount slip={slip} />
      {status === 'paid' ? (
        <p>
          {(slip.transfer_amount < 0 ? texts.broughtBy : texts.paidBy)
            .replace('{date}', formatDay(slip.paid_on ?? ''))
            .replace('{account}', slip.cash_account_name ?? '')
            .replace('{name}', slip.paid_by_name ?? messages.history.system)}
        </p>
      ) : null}
      {status === 'unpaid' && holdsRole(brand, payrollReaders) ? (
        <PayWages
          lines={[{ wage_payment_id: slip.id, transfer_amount: slip.transfer_amount }]}
        />
      ) : null}
      {status === 'voided' ? null : (
        <Button asChild variant="outline" className="self-start">
          <Link
            to="/print/payroll/$payday/slips"
            params={{ payday: slip.pays_on }}
            search={{ slip: slip.id }}
          >
            {texts.printSlip}
          </Link>
        </Button>
      )}
      {status === 'voided' ? null : (
        <PayItems workerId={slip.worker_id} payday={slip.pays_on} slipId={slip.id} />
      )}
      <RecordStamps record={slip} />
      {status === 'paid' && holdsRole(brand, payrollReaders) ? (
        <VoidRecord
          name="undo-paid"
          title={texts.undoPaid}
          body={texts.undoPaidBody}
          ownVoidUntil={null}
          change={(reason) => undoPaid(client, slip.id, reason)}
        />
      ) : null}
      {status === 'unpaid' && holdsRole(brand, payrollStaff) ? (
        <VoidRecord
          name="void-slip"
          title={texts.unlock}
          body={texts.unlockBody}
          ownVoidUntil={null}
          change={(reason) => voidSlip(client, slip.id, reason)}
        />
      ) : null}
    </div>
  )
}

function SlipAccount({ slip }: { slip: Slip }) {
  if (!slip.account_number) return <p>{messages.worker.noAccount}</p>
  return (
    <div className="flex flex-col">
      <span className="text-muted-foreground">{messages.worker.account}</span>
      <span className="break-words font-bold text-lg">
        {slip.account_provider} {slip.account_number}
      </span>
      <span className="break-words">
        {messages.worker.holder.replace('{name}', slip.account_holder ?? '')}
      </span>
    </div>
  )
}
