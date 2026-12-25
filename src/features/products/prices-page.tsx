import { useQueryClient } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { Controller } from 'react-hook-form'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { MoneyField } from '@/shared/ui/money-field'
import { getProduct, type Product, type SizePrice, savePrices } from './product-requests'
import { productReaders } from './product-roles'
import { useProduct } from './use-product'

const texts = messages.product
const priceRules = z.record(z.string(), z.string())

function toTyped(prices: SizePrice[]) {
  return Object.fromEntries(prices.map(({ id, price }) => [id, String(price ?? '')]))
}

export function PricesPage() {
  const { modelId = '' } = useParams({ strict: false })
  return (
    <RoleOnly title={texts.prices} roles={productReaders}>
      <OpenPrices key={modelId} modelId={modelId} />
    </RoleOnly>
  )
}

function OpenPrices({ modelId }: { modelId: string }) {
  const product = useProduct(modelId)

  if (product.data === undefined) {
    return product.isError ? (
      <RetryPage error={product.error} onRetry={() => product.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  if (product.data === null) {
    return (
      <ScreenMessage
        title={messages.settings.notFound}
        back={<BackLink to="/products">{texts.title}</BackLink>}
      />
    )
  }
  const { code, can_edit_prices } = product.data
  return (
    <ScreenMessage
      title={texts.prices}
      back={
        <BackLink to="/products/$modelId" params={{ modelId }}>
          {code}
        </BackLink>
      }
      {...(can_edit_prices ? {} : { body: messages.error.notAllowed })}
    >
      {can_edit_prices ? <PricesForm product={product.data} /> : null}
    </ScreenMessage>
  )
}

function PricesForm({ product }: { product: Product }) {
  const client = useClient()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const { id: modelId, prices } = product

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'product_prices', recordId: modelId }}
      rules={priceRules}
      labels={Object.fromEntries(prices.map(({ id, name }) => [id, name]))}
      load={async () => toTyped((await getProduct(client, modelId))?.prices ?? [])}
      save={(typed, draft) =>
        savePrices(
          client,
          modelId,
          Object.entries(typed).map(([size_id, price]) => ({
            size_id,
            price: price === '' ? null : Number(price),
          })),
          draft,
        )
      }
      onSaved={async () => {
        await refreshRecords(queryClient)
        await navigate({ to: '/products/$modelId', params: { modelId }, replace: true })
      }}
    >
      {({ control }) => (
        <>
          <p className="text-muted-foreground">{texts.priceHint}</p>
          {prices.map(({ id, name }) => (
            <Controller
              key={id}
              control={control}
              name={id}
              render={({ field }) => (
                <MoneyField label={name} {...field} value={field.value ?? ''} />
              )}
            />
          ))}
        </>
      )}
    </DraftForm>
  )
}
