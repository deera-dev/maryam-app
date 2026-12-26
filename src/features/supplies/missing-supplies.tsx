import { MissingPanel } from '@/shared/entry-table/missing-panel'
import { changeRecord, keepRecords, removeRecord } from '@/shared/entry-table/new-records'
import { messages } from '@/shared/messages'
import type { Bought } from './buy-rows'
import { createNewSupply, type NewSupplies, readNewSupplies } from './new-supplies'
import { NewSupplyCard } from './new-supply-card'
import type { BoughtForm } from './supply-rows'

type MissingSuppliesProps = { form: BoughtForm; bought: Bought }

export function MissingSupplies({ form, bought }: MissingSuppliesProps) {
  const { getValues, setValue, formState } = form
  const known = readNewSupplies(form.watch('new_supplies'))
  const read = () => readNewSupplies(getValues('new_supplies'))
  const write = (next: NewSupplies) =>
    setValue('new_supplies', JSON.stringify(next), {
      shouldValidate: formState.isSubmitted,
    })
  const error = formState.errors.new_supplies

  return (
    <>
      <MissingPanel
        hint={messages.buySupply.unknownSupply}
        items={bought.missing}
        onRegister={(keys) =>
          write(
            keepRecords(
              read(),
              bought.missing.filter(({ key }) => keys.includes(key)),
              createNewSupply,
            ),
          )
        }
      />
      {bought.usedKeys.map((key) => {
        const supply = known[key]
        if (!supply) return null
        return (
          <NewSupplyCard
            key={key}
            supply={supply}
            problems={
              formState.isSubmitted ? (bought.addedProblems[supply.id] ?? {}) : {}
            }
            onChange={(changes) =>
              write(changeRecord(read(), key, changes, ['supply_type_id']))
            }
            onRemove={() => write(removeRecord(read(), key))}
          />
        )
      })}
      {error && bought.usedKeys.length > 0 ? (
        <p role="alert" className="text-destructive">
          {error.message}
        </p>
      ) : null}
    </>
  )
}
