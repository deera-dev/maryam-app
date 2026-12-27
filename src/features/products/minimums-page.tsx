import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { formatNumber } from '@/shared/format'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { FormField } from '@/shared/ui/form-field'
import { getMinimums, type SizeMinimum, saveMinimums } from './stock-requests'
import { useProduct } from './use-product'

const texts = messages.productMinimum
const minimumRules = z.record(
  z.string(),
  z
    .string()
    .trim()
    .regex(/^\d{0,5}$/, texts.check),
)

const toTyped = (sizes: SizeMinimum[]) =>
  Object.fromEntries(
    sizes.map(({ size_id, minimum_quantity }) => [
      size_id,
      String(minimum_quantity ?? ''),
    ]),
  )

export function MinimumsPage() {
  const { modelId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.title}>
      <OpenMinimums key={modelId} modelId={modelId} />
    </RoleOnly>
  )
}

function OpenMinimums({ modelId }: { modelId: string }) {
  const client = useClient()
  const product = useProduct(modelId)
  const sizes = useQuery({
    queryKey: ['stock', 'minimums', modelId],
    queryFn: () => getMinimums(client, modelId),
  })
  if (product.data === undefined || sizes.data === undefined) {
    const failed = product.isError ? product : sizes
    return failed.isError ? (
      <RetryPage error={failed.error} onRetry={() => failed.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (product.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/products">{messages.product.title}</BackLink>}
      />
    )
  }
  return (
    <ScreenMessage
      title={texts.title}
      back={
        <BackLink to="/products/$modelId" params={{ modelId }}>
          {product.data.code}
        </BackLink>
      }
    >
      <MinimumsForm modelId={modelId} sizes={sizes.data} />
    </ScreenMessage>
  )
}

function MinimumsForm({ modelId, sizes }: { modelId: string; sizes: SizeMinimum[] }) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'product_minimums', recordId: modelId }}
      rules={minimumRules}
      labels={Object.fromEntries(
        sizes.map(({ size_id, size_name }) => [size_id, size_name]),
      )}
      load={async () => toTyped(await getMinimums(client, modelId))}
      save={(typed, draft) =>
        saveMinimums(
          client,
          modelId,
          Object.entries(typed).map(([size_id, minimum]) => ({
            size_id,
            minimum_quantity: minimum === '' ? null : Number(minimum),
          })),
          draft,
        )
      }
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/products/$modelId', params: { modelId }, replace: true })
      }}
    >
      {({ register, formState: { errors } }) => (
        <>
          <p className="text-muted-foreground">{texts.hint}</p>
          {sizes.map(({ size_id, size_name, quantity }) => (
            <FormField
              key={size_id}
              label={size_name}
              hint={texts.left.replace('{quantity}', formatNumber(quantity))}
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              error={errors[size_id]?.message}
              {...register(size_id)}
            />
          ))}
        </>
      )}
    </DraftForm>
  )
}
