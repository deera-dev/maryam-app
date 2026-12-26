import type { UseFormReturn } from 'react-hook-form'
import { formatRupiah } from '@/shared/format'
import { messages } from '@/shared/messages'
import type { previewFixedCosts } from './fixed-cost-requests'
import type { FixedCostInput, FixedCostOutput } from './fixed-cost-rules'

const texts = messages.fixedCost

type AddedCostsProps = {
  form: UseFormReturn<FixedCostInput, unknown, FixedCostOutput>
  result: Awaited<ReturnType<typeof previewFixedCosts>>
}

export function AddedCosts({ form, result }: AddedCostsProps) {
  const { production_total, stores, model_count, changed_final_count } = result
  const day = form.watch('starts_on')
  const added = [
    { id: 'production', label: texts.addedToProduction, amount: production_total },
    ...stores.map((store) => ({
      id: store.id,
      label: texts.addedInStore.replace('{store}', store.name),
      amount: store.added,
    })),
  ]
  return (
    <section
      aria-label={texts.added}
      className="panel flex max-w-xl flex-col gap-3 px-5 py-5"
    >
      <h2 className="title text-2xl">{texts.added}</h2>
      <dl>
        {added.map(({ id, label, amount }) => (
          <div
            key={id}
            className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-3"
          >
            <dt className="min-w-0 break-words">{label}</dt>
            <dd className="font-bold">{formatRupiah(amount)}</dd>
          </div>
        ))}
      </dl>
      <p>
        {model_count > 0
          ? texts.reach.replace('{amount}', String(model_count))
          : texts.reachNothing}
      </p>
      {changed_final_count > 0 ? (
        <label className="flex min-h-13 cursor-pointer items-center justify-between gap-4">
          <span className="min-w-0 font-semibold">
            {texts.confirm.replace('{amount}', String(changed_final_count))}
          </span>
          <input
            type="checkbox"
            className="toggle outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
            checked={form.watch('confirmed_day') === day}
            onChange={({ target }) =>
              form.setValue('confirmed_day', target.checked ? day : '', {
                shouldDirty: true,
              })
            }
          />
        </label>
      ) : null}
    </section>
  )
}
