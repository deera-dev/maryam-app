import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenMessage } from '@/shared/screen-message'
import { OpenedSale } from './opened-sale'
import { RefundTotal } from './refund-total'
import { ReturnFields } from './return-fields'
import { recordReturn } from './return-requests'
import { returnRules } from './return-rules'
import type { Sale } from './sale-requests'
import { saleStaff } from './sale-roles'
import { usePrintAfterReturn } from './use-print-after-sale'

const texts = messages.salesReturn

export function NewReturnPage() {
  return (
    <RoleOnly title={texts.record} roles={saleStaff}>
      <OpenedSale>
        {(sale) => (
          <ScreenMessage
            title={texts.record}
            body={texts.recordBody}
            back={
              <BackLink to="/sales/$saleId" params={{ saleId: sale.id }}>
                {sale.document_number}
              </BackLink>
            }
          >
            {sale.can_return ? <ReturnForm sale={sale} /> : <p>{texts.nothingLeft}</p>}
          </ScreenMessage>
        )}
      </OpenedSale>
    </RoleOnly>
  )
}

function ReturnForm({ sale }: { sale: Sale }) {
  const client = useClient()
  const navigate = useNavigate()
  const printAfterReturn = usePrintAfterReturn()
  const { brand } = useCurrentStaff()
  const [returnId] = useState(() => crypto.randomUUID())

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'sales_return', recordId: sale.id }}
      rules={returnRules}
      labels={{
        items: messages.sale.goods,
        refund_method: texts.refund,
        reason: texts.reason,
      }}
      load={async () => ({
        items: '{}',
        refund_method: sale.payment_method === 'cash' ? 'cash' : 'transfer',
        reason: '',
      })}
      save={(values, draft) =>
        recordReturn(
          client,
          { sales_return_id: returnId, sale_id: sale.id, ...values },
          draft,
        )
      }
      onSaved={() => {
        void printAfterReturn(returnId)
        return navigate({
          to: '/sales/returns/$returnId',
          params: { returnId },
          replace: true,
        })
      }}
      total={({ watch }) => <RefundTotal saleId={sale.id} items={watch('items')} />}
    >
      {(form) => <ReturnFields sale={sale} form={form} />}
    </DraftForm>
  )
}
