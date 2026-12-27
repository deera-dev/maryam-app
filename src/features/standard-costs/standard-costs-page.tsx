import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatDay, formatRupiah, today } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { StandardCostFields } from './standard-cost-fields'
import {
  getStandardCosts,
  type StandardCosts,
  saveStandardCosts,
} from './standard-cost-requests'
import { readStandardCosts, usualNames, writeStandardCosts } from './standard-cost-rows'
import {
  type StandardCostInput,
  type StandardCostOutput,
  standardCostRules,
} from './standard-cost-rules'

const texts = messages.standardCost

export function StandardCostsPage() {
  return (
    <RoleOnly title={texts.title} roles="set_cost">
      <OpenedCosts />
    </RoleOnly>
  )
}

function OpenedCosts() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { comesBack } = useLocation().state
  const saved = useQuery({
    queryKey: ['product_costs', 'standards', brand.id],
    queryFn: () => getStandardCosts(client, brand.id),
  })
  if (saved.data === undefined) {
    return saved.isError ? (
      <RetryPage error={saved.error} onRetry={() => saved.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  return (
    <ScreenMessage
      title={texts.title}
      body={texts.body}
      back={
        comesBack ? (
          <BackLink to="/products/costs">{messages.productModelCost.title}</BackLink>
        ) : (
          <BackLink to="/settings">{messages.settings.title}</BackLink>
        )
      }
    >
      <StandardCostsForm saved={saved.data} />
    </ScreenMessage>
  )
}

function StandardCostsForm({ saved }: { saved: StandardCosts }) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  async function load(): Promise<StandardCostInput> {
    const { lines } = await getStandardCosts(client, brand.id)
    return {
      rows: lines.length > 0 ? writeStandardCosts(lines) : usualNames,
      reach: lines.length > 0 ? 'later' : 'all',
      starts_on: today(),
    }
  }

  return (
    <DraftForm<StandardCostInput, StandardCostOutput>
      target={{ brandId: brand.id, formName: 'standard_costs', recordId: brand.id }}
      rules={standardCostRules}
      labels={{ rows: texts.table, reach: texts.reach, starts_on: texts.from }}
      describe={{ starts_on: formatDay }}
      isWide
      load={load}
      save={(standards, draft) => saveStandardCosts(client, brand.id, standards, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/settings' })
      }}
      total={(form) => <EachPiece rows={form.watch('rows')} />}
    >
      {(form) => <StandardCostFields form={form} saved={saved} />}
    </DraftForm>
  )
}

function EachPiece({ rows }: { rows: string }) {
  const total = readStandardCosts(rows).lines.reduce(
    (sum, { quantity, unit_price }) => sum + Math.round(quantity * unit_price),
    0,
  )
  return (
    <>
      <span className="font-semibold">{texts.total}</span>
      <span className="title break-words text-2xl">{formatRupiah(total)}</span>
    </>
  )
}
