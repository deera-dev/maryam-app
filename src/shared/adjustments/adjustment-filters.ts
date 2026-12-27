import { useQuery } from '@tanstack/react-query'
import type { Database } from '@/lib/database.types'
import { type AppClient, useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import type { ListPage } from '@/shared/list/use-listed-rows'
import { messages } from '@/shared/messages'
import { inUse, useChoices } from '@/shared/records/use-choices'

type Enums = Database['public']['Enums']
export type AdjustmentFilter =
  'dates' | 'directions' | 'kinds' | 'people' | 'recorders' | 'statuses'
type Labels = {
  direction: string
  directions: Record<Enums['pay_direction'], string>
  statuses: Record<Enums['pay_adjustment_status'], string>
}

const shared = messages.payAdjustment

async function listPeople(client: AppClient, brandId: string, ofStaff: boolean) {
  const { data, error } = await client.rpc('list_adjustment_people', {
    brand_id: brandId,
    of_staff: ofStaff,
  })
  if (error) throw error
  return data
}

const optionsOf = (names: Record<string, string>) =>
  Object.entries(names).map(([value, label]) => ({ value, label }))

export function useAdjustmentFilters(texts: Labels, ofStaff: boolean) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const additions = useChoices('addition_kinds')
  const deductions = useChoices('deduction_kinds')
  const { data: people = [] } = useQuery({
    queryKey: [ofStaff ? 'salaries' : 'pay_adjustments', 'people', brand.id],
    queryFn: () => listPeople(client, brand.id, ofStaff),
  })
  const pick = (isRecorder: boolean) =>
    people
      .filter(({ is_recorder }) => is_recorder === isRecorder)
      .map(({ id, name }) => ({ value: id, label: name }))
  const kinds = [
    ...inUse(additions.data).map((kind) => ({ ...kind, direction: 'addition' as const })),
    ...inUse(deductions.data).map((kind) => ({
      ...kind,
      direction: 'deduction' as const,
    })),
  ]

  return [
    { id: 'dates' as const, label: shared.day, options: [], isDates: true },
    {
      id: 'directions' as const,
      label: texts.direction,
      options: optionsOf(texts.directions),
    },
    {
      id: 'kinds' as const,
      label: shared.kind,
      options: kinds.map(({ value, label, direction }) => ({
        value,
        label: kinds.some((kind) => kind.label === label && kind.value !== value)
          ? `${label} (${texts.directions[direction].toLowerCase()})`
          : label,
      })),
    },
    { id: 'people' as const, label: shared.person, options: pick(false) },
    { id: 'recorders' as const, label: shared.recorder, options: pick(true) },
    {
      id: 'statuses' as const,
      label: messages.settings.statusLabel,
      options: optionsOf(texts.statuses),
    },
  ].filter(({ options, isDates }) => isDates || options.length > 0)
}

export function readAdjustmentPage({
  chosen,
  after_id,
  ...page
}: ListPage<Enums['amount_sort'], AdjustmentFilter>) {
  const [occurred_from, occurred_until] = chosen.dates ?? []
  return {
    ...page,
    ...(after_id ? { after_id } : {}),
    ...(occurred_from ? { occurred_from } : {}),
    ...(occurred_until ? { occurred_until } : {}),
    only_directions: (chosen.directions ?? []) as Enums['pay_direction'][],
    only_statuses: (chosen.statuses ?? []) as Enums['pay_adjustment_status'][],
    only_kind_ids: chosen.kinds ?? [],
    only_person_ids: chosen.people ?? [],
    only_recorder_ids: chosen.recorders ?? [],
  }
}
