import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { managesBrand, seesCosts, useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { toOptions } from '@/shared/list/to-options'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { MoneyField } from '@/shared/ui/money-field'
import { SwitchField } from '@/shared/ui/switch-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { getProductCosts, saveProductCosts } from './cost-requests'

const texts = messages.productModelCost
const highest = 100_000_000_000
const amount = z
  .string()
  .transform(Number)
  .refine((typed) => typed <= highest, texts.checkAmount)

const isOn = z.string().transform((typed) => typed === 'yes')
const switches = {
  without_supplies: texts.withoutSupplies,
  without_finishing: texts.withoutFinishing,
}

const costRules = z.object({
  basis: z.string().transform((typed) => (typed === 'total' ? 'total' : 'per_piece')),
  lining_cost: amount,
  embroidery_cost: amount,
  note: z.string().trim().max(500, messages.check.tooLong),
  known_cost: amount.transform((typed) => typed || null),
  without_supplies: isOn,
  without_finishing: isOn,
})

export function SetCostsPage() {
  const { modelId = '' } = useParams({ strict: false })
  const client = useClient()
  const { brand } = useCurrentStaff()
  const mayEdit = managesBrand(brand) && seesCosts(brand)
  const costs = useQuery({
    queryKey: ['product_costs', 'model', modelId],
    queryFn: () => getProductCosts(client, modelId),
    enabled: mayEdit,
  })

  if (!mayEdit) {
    return <ScreenMessage title={texts.set} body={messages.error.notAllowed} />
  }
  if (costs.data === undefined) {
    return costs.isError ? (
      <RetryPage error={costs.error} onRetry={() => costs.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (costs.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/products/costs">{texts.title}</BackLink>}
      />
    )
  }
  return (
    <ScreenMessage
      title={texts.set}
      back={
        <BackLink to="/products/$modelId" params={{ modelId }}>
          {costs.data.code}
        </BackLink>
      }
    >
      <CostsForm key={modelId} modelId={modelId} />
    </ScreenMessage>
  )
}

function CostsForm({ modelId }: { modelId: string }) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'product_costs', recordId: modelId }}
      rules={costRules}
      labels={{
        basis: texts.basis,
        lining_cost: texts.lining,
        embroidery_cost: texts.embroidery,
        note: messages.purchase.noteShort,
        known_cost: texts.knownShort,
        ...switches,
      }}
      load={async () => {
        const typed = (await getProductCosts(client, modelId))?.typed
        return {
          basis: typed?.basis ?? 'per_piece',
          lining_cost: String(typed?.lining_cost || ''),
          embroidery_cost: String(typed?.embroidery_cost || ''),
          note: typed?.note ?? '',
          known_cost: String(typed?.known_cost ?? ''),
          without_supplies: typed?.without_supplies ? 'yes' : '',
          without_finishing: typed?.without_finishing ? 'yes' : '',
        }
      }}
      save={(costs, draft) => saveProductCosts(client, modelId, costs, draft)}
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({
          to: '/products/$modelId',
          params: { modelId },
          search: { tab: 'cost' },
          replace: true,
        })
      }}
    >
      {({ control, register, setValue, watch, formState: { errors } }) => (
        <>
          <p className="text-muted-foreground">{texts.setHint}</p>
          <SwitchField
            label={texts.basis}
            choices={toOptions(texts.bases)}
            {...register('basis')}
          />
          {(['lining_cost', 'embroidery_cost'] as const).map((name) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field, fieldState }) => (
                <MoneyField
                  label={name === 'lining_cost' ? texts.lining : texts.embroidery}
                  error={fieldState.error?.message}
                  {...field}
                />
              )}
            />
          ))}
          {(['without_supplies', 'without_finishing'] as const).map((name) => (
            <label
              key={name}
              className="flex min-h-13 cursor-pointer items-center justify-between gap-4 font-semibold"
            >
              {switches[name]}
              <input
                type="checkbox"
                className="toggle outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
                checked={watch(name) === 'yes'}
                onChange={({ target }) =>
                  setValue(name, target.checked ? 'yes' : '', { shouldDirty: true })
                }
              />
            </label>
          ))}
          <Controller
            control={control}
            name="known_cost"
            render={({ field, fieldState }) => (
              <MoneyField
                label={texts.known}
                hint={texts.knownHint}
                error={fieldState.error?.message}
                {...field}
              />
            )}
          />
          <TextAreaField
            label={messages.purchase.note}
            error={errors.note?.message}
            {...register('note')}
          />
        </>
      )}
    </DraftForm>
  )
}
