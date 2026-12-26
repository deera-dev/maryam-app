import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatRupiah, today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { refreshRecords } from '@/shared/records/refresh-records'
import { useLikelyAccount } from '../use-likely-account'
import { PaymentFields } from './payment-fields'
import { loadOpenDebts, recordPayment } from './payment-requests'
import { type PaymentInput, type PaymentOutput, paymentRules } from './payment-rules'
import type { PaymentSearch } from './payment-search'
import { chooseDebts, preferDebt } from './payment-values'
import { splitPayment } from './split-payment'

const texts = messages.debt

const labels = {
  supplier_id: messages.supplier.title,
  debt_ids: texts.debts,
  amount: texts.amount,
  cash_account_id: messages.cashEntry.from,
  paid_on: texts.paidOn,
  note: messages.purchase.noteShort,
}

export function NewPaymentPage() {
  return (
    <NewRecordPage
      title={texts.payTitle}
      formName="payable_payment"
      page={{ to: '/finance/debts/pay' }}
      listPage={{ to: '/finance/debts' }}
      listTitle={texts.title}
      roles="money"
    >
      {(draftId) => <PaymentForm draftId={draftId} />}
    </NewRecordPage>
  )
}

function PaymentForm({ draftId }: { draftId: string | undefined }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const { supplier = '', debt }: PaymentSearch = useSearch({ strict: false })
  const { findAccount, keepAccount } = useLikelyAccount('debt-payment')
  const loadDebts = (supplierId: string) =>
    loadOpenDebts(client, queryClient, brand.id, supplierId)

  return (
    <DraftForm<PaymentInput, PaymentOutput>
      key={debt ?? supplier}
      target={{ brandId: brand.id, formName: 'payable_payment', recordId: null }}
      draftId={draftId}
      rules={paymentRules}
      labels={labels}
      describe={{
        debt_ids: (ids) =>
          texts.countDebts.replace('{count}', `${ids.split(',').length}`),
      }}
      load={async () => ({
        supplier_id: supplier,
        ...chooseDebts(preferDebt(await loadDebts(supplier), debt)),
        cash_account_id: await findAccount(),
        paid_on: today(),
        note: '',
      })}
      save={async ({ debt_ids, amount, ...values }, draft) => {
        const debts = await loadDebts(values.supplier_id)
        const { items, left } = splitPayment(
          debts.filter(({ id }) => debt_ids.includes(id)),
          amount,
        )
        if (left > 0) throw { code: 'PP002' }
        await recordPayment(client, brand.id, { ...values, items }, draft)
        keepAccount(values.cash_account_id)
      }}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/finance/debts', replace: true })
      }}
      total={(form) => {
        const amount = Number(form.watch('amount'))
        return amount > 0 ? (
          <>
            <span className="font-semibold">{texts.amount}</span>
            <span className="title text-xl">{formatRupiah(amount)}</span>
          </>
        ) : null
      }}
    >
      {(form) => <PaymentFields form={form} loadDebts={loadDebts} />}
    </DraftForm>
  )
}
