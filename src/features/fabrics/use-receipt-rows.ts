import { useMemo } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { type EntryRow, readRows, writeRows } from '@/shared/entry-table/entry-rows'
import type { EntryValue, RowEvents } from '@/shared/entry-table/use-line-actions'
import type { FabricDirectory } from './fabric-directory'
import type { ReceiveForm } from './receive-fields'
import { getLastPurchase } from './receive-requests'

function fillPrices(rows: EntryRow[], fabric: string, price: string) {
  return rows.map((row) =>
    row.fabric === fabric && !row.price ? { ...row, price } : row,
  )
}

export function useReceiptRows(form: ReceiveForm, fabrics: FabricDirectory) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return useMemo(() => {
    const { getValues, setValue } = form
    const value: EntryValue = {
      read: () => getValues('rows'),
      write: (rows) =>
        setValue('rows', rows, { shouldValidate: form.formState.isSubmitted }),
    }

    async function fillFromLast(fabricId: string, label: string) {
      const last = await getLastPurchase(client, brand.id, fabricId).catch(() => null)
      if (last?.unit_price) {
        const rows = readRows(value.read())
        value.write(writeRows(fillPrices(rows, label, String(last.unit_price))))
      }
      if (getValues('supplier_id')) return
      const known = fabrics.choices.find(({ id }) => id === fabricId)
      setValue('supplier_id', last?.supplier_id ?? known?.supplierId ?? '')
      if (!last) return
      setValue('payment', last.payment)
      if (last.cash_account_id) setValue('cash_account_id', last.cash_account_id)
    }

    const events: Required<RowEvents> = {
      onChoose(place, column, choice) {
        const fabric =
          column === 'fabric' && fabrics.choices.find(({ id }) => id === choice.id)
        if (!fabric) return
        const rows = readRows(value.read())
        const row = rows[place] ?? {}
        const isAlone = rows.filter((other) => other.fabric === fabric.label).length === 1
        if (isAlone && !row.color) {
          const everyColor = fabric.colors.choices.map(({ label }) => ({
            ...row,
            color: label,
          }))
          rows.splice(place, 1, ...(everyColor.length > 0 ? everyColor : [row]))
          value.write(writeRows(rows))
        }
        fillFromLast(fabric.id, fabric.label)
      },
      onLeave(place, column) {
        if (column !== 'price') return
        const rows = readRows(value.read())
        const { fabric = '', price = '' } = rows[place] ?? {}
        if (fabric && Number(price) > 0) {
          value.write(writeRows(fillPrices(rows, fabric, price)))
        }
      },
    }
    return { value, events }
  }, [client, brand.id, form, fabrics])
}
