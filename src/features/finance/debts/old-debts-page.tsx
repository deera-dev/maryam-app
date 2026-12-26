import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { createDirectory, type Directory } from '@/shared/entry-table/directory'
import { formatRupiah } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { NewRecordPage } from '@/shared/records/new-record-page'
import { useChoices } from '@/shared/records/use-choices'
import { RetryMessage } from '@/shared/retry-message'
import { sumOf } from '../use-balances'
import { OldDebtFields } from './old-debt-fields'
import { recordOldDebts } from './old-debt-requests'
import {
  type OldDebtInput,
  type OldDebtOutput,
  oldDebtRules,
  readTypedDebts,
} from './old-debt-rules'

const texts = messages.openingDebt
const duplicates = [
  {
    field: 'new_suppliers' as const,
    message: texts.duplicateSupplier,
    constraint: 'suppliers_name_key',
  },
  { field: 'rows' as const, message: texts.duplicate },
]

export function OldDebtsPage() {
  return (
    <NewRecordPage
      title={texts.add}
      formName="opening_payables"
      page={{ to: '/finance/debts/opening' }}
      listPage={{ to: '/finance/debts' }}
      listTitle={messages.debt.title}
      roles="money"
    >
      {(draftId) => <KnownSuppliers draftId={draftId} />}
    </NewRecordPage>
  )
}

type DraftProps = { draftId: string | undefined }

function KnownSuppliers({ draftId }: DraftProps) {
  const known = useChoices('suppliers')
  const suppliers = useMemo(
    () =>
      known.data &&
      createDirectory(
        known.data.map(({ id, name, archived_at }) => ({
          id,
          label: name,
          ...(archived_at ? { detail: messages.settings.status.archived } : {}),
        })),
      ),
    [known.data],
  )
  if (suppliers) return <OldDebtForm draftId={draftId} suppliers={suppliers} />
  return known.isError ? (
    <RetryMessage error={known.error} onRetry={() => known.refetch()} />
  ) : (
    <Loading />
  )
}

function OldDebtForm({ draftId, suppliers }: DraftProps & { suppliers: Directory }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()
  const rules = useMemo(() => oldDebtRules(suppliers), [suppliers])

  return (
    <DraftForm<OldDebtInput, OldDebtOutput>
      target={{ brandId: brand.id, formName: 'opening_payables', recordId: null }}
      draftId={draftId}
      rules={rules}
      labels={{ rows: texts.table, new_suppliers: texts.newSuppliers }}
      duplicate={duplicates}
      isWide
      load={async () => ({ rows: '', new_suppliers: '' })}
      save={(values, draft) => recordOldDebts(client, brand.id, values, draft)}
      onSaved={() => navigate({ to: '/finance/debts', replace: true })}
      total={(form) => {
        const { lines } = readTypedDebts(form.watch(), suppliers)
        return lines.length > 0 ? (
          <>
            <span className="font-semibold">
              {texts.count.replace('{amount}', String(lines.length))}
            </span>
            <span className="title break-words text-2xl">
              {formatRupiah(sumOf(lines, ({ amount }) => amount))}
            </span>
          </>
        ) : null
      }}
    >
      {(form) => <OldDebtFields form={form} suppliers={suppliers} />}
    </DraftForm>
  )
}
