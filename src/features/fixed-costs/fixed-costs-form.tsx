import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import type { Directory } from '@/shared/entry-table/directory'
import { formatDay, formatRupiah, today } from '@/shared/format'
import { Loading } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { RetryMessage } from '@/shared/retry-message'
import {
  firstCutDay,
  getFixedCosts,
  listStores,
  saveFixedCosts,
} from './fixed-cost-requests'
import { placesFor, writeFixedCosts } from './fixed-cost-rows'
import {
  type FixedCostInput,
  type FixedCostOutput,
  fixedCostRules,
} from './fixed-cost-rules'
import { FixedCostsFields } from './fixed-costs-fields'
import { useCostPreview } from './use-cost-preview'

const texts = messages.fixedCost

export function FixedCostsForm() {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const stores = useQuery({
    queryKey: ['stores', 'fixed-costs', brand.id],
    queryFn: () => listStores(client, brand.id),
  })
  const places = useMemo(() => stores.data && placesFor(stores.data), [stores.data])
  if (places) return <OpenedForm places={places} />
  return stores.isError ? (
    <RetryMessage error={stores.error} onRetry={() => stores.refetch()} />
  ) : (
    <Loading />
  )
}

function OpenedForm({ places }: { places: Directory }) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const rules = useMemo(() => fixedCostRules(places), [places])

  async function load(): Promise<FixedCostInput> {
    const current = await getFixedCosts(client, brand.id)
    const starts_on = current ? today() : await firstCutDay(client, brand.id)
    return {
      starts_on: starts_on ?? today(),
      rounding: String(current?.rounding_step ?? 500),
      rows: current ? writeFixedCosts(current.lines) : '',
      confirmed_day: '',
    }
  }

  return (
    <DraftForm<FixedCostInput, FixedCostOutput>
      target={{ brandId: brand.id, formName: 'fixed_costs', recordId: brand.id }}
      rules={rules}
      labels={{
        starts_on: texts.from,
        rounding: texts.rounding,
        rows: texts.table,
        confirmed_day: texts.confirmed,
      }}
      describe={{ starts_on: formatDay }}
      isWide
      load={load}
      save={(values, draft) => saveFixedCosts(client, brand.id, values, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/settings/fixed-costs', replace: true })
      }}
      total={(form) => <ProductionTotal typed={form.watch()} places={places} />}
    >
      {(form) => <FixedCostsFields form={form} places={places} />}
    </DraftForm>
  )
}

function ProductionTotal({
  typed,
  places,
}: {
  typed: FixedCostInput
  places: Directory
}) {
  const { result } = useCostPreview(typed, places)
  if (!result) return null
  return (
    <>
      <span className="font-semibold">{texts.addedToProduction}</span>
      <span className="title break-words text-2xl">
        {formatRupiah(result.production_total)}
      </span>
    </>
  )
}
