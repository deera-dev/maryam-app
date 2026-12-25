import { type Choice, createDirectory } from '@/shared/entry-table/directory'
import { messages } from '@/shared/messages'
import type { SupplyUnit } from '@/shared/supplies/supply-names'
import type { listKnownSupplies } from './buy-requests'

export const unitName = (unit: SupplyUnit) => messages.supply.units[unit].toLowerCase()

export type SupplyChoice = Choice & { unit: SupplyUnit }

export function buildSupplyDirectory(
  supplies: Awaited<ReturnType<typeof listKnownSupplies>>,
) {
  return createDirectory(
    supplies
      .filter(({ archived_at }) => archived_at === null)
      .map(
        ({ id, name, code, unit }): SupplyChoice => ({
          id,
          label: name,
          detail: [code, unitName(unit)].filter(Boolean).join(' · '),
          names: [code ?? ''],
          unit,
        }),
      ),
  )
}

export type SupplyDirectory = ReturnType<typeof buildSupplyDirectory>
