import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { MissingPanel } from '@/shared/entry-table/missing-panel'
import { changeRecord, keepRecords, removeRecord } from '@/shared/entry-table/new-records'
import { messages } from '@/shared/messages'
import { NewFabricCard } from './new-fabric-card'
import {
  createNewFabric,
  type NewFabrics,
  readNewColors,
  readNewFabrics,
} from './new-fabrics'
import type { Receipt } from './receipt-rows'
import type { ReceiptForm } from './receipt-table'
import { suggestShortCodes } from './receive-requests'

const texts = messages.receiveFabric

type MissingFabricsProps = {
  form: ReceiptForm
  receipt: Receipt
  asksSupplier?: boolean
}

export function MissingFabrics(props: MissingFabricsProps) {
  const { form, receipt, asksSupplier = false } = props
  const client = useClient()
  const { brand } = useCurrentStaff()
  const { getValues, setValue, formState } = form
  const showsProblems = formState.isSubmitted
  const shouldValidate = formState.isSubmitted
  const { missingFabrics, missingColors, usedKeys, addedProblems } = receipt
  const known = readNewFabrics(form.watch('new_fabrics'))
  const read = () => readNewFabrics(getValues('new_fabrics'))
  const write = (next: NewFabrics) =>
    setValue('new_fabrics', JSON.stringify(next), { shouldValidate })

  async function registerFabrics(keys: string[]) {
    const chosen = missingFabrics.filter(({ key }) => keys.includes(key))
    write(keepRecords(read(), chosen, createNewFabric))
    const taken = Object.values(read()).map(({ short_code }) => short_code)
    const names = chosen.map(({ label }) => label)
    const codes = await suggestShortCodes(client, brand.id, names, taken).catch(() => [])
    let next = read()
    chosen.forEach(({ key }, index) => {
      const code = codes[index]
      if (code && next[key]?.short_code === '') {
        next = changeRecord(next, key, { short_code: code })
      }
    })
    write(next)
  }

  function registerColors(keys: string[]) {
    const colors = [...readNewColors(getValues('new_colors')), ...keys]
    setValue('new_colors', JSON.stringify(colors), { shouldValidate })
  }

  const missing = [...missingFabrics, ...missingColors]
  return (
    <>
      <MissingPanel
        hint={texts.unknownFabric}
        items={missing}
        onRegister={(keys) => {
          registerColors(
            missingColors.flatMap(({ key }) => (keys.includes(key) ? [key] : [])),
          )
          if (missingFabrics.some(({ key }) => keys.includes(key))) registerFabrics(keys)
        }}
      />
      {usedKeys.map((key) => {
        const fabric = known[key]
        if (!fabric) return null
        return (
          <NewFabricCard
            key={key}
            title={texts.newFabric.replace('{name}', fabric.name)}
            fabric={fabric}
            asksSupplier={asksSupplier}
            problems={showsProblems ? (addedProblems[fabric.id] ?? {}) : {}}
            onChange={(changes) =>
              write(changeRecord(read(), key, changes, ['fabric_type_id', 'supplier_id']))
            }
            onRemove={() => write(removeRecord(read(), key))}
          />
        )
      })}
      {formState.errors.new_fabrics && usedKeys.length > 0 ? (
        <p role="alert" className="text-destructive">
          {formState.errors.new_fabrics.message}
        </p>
      ) : null}
    </>
  )
}
