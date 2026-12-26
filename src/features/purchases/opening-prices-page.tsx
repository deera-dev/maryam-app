import { useQuery } from '@tanstack/react-query'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { LoadingPage } from '@/shared/loading'
import { messages } from '@/shared/messages'
import { BackLink } from '@/shared/records/role-only'
import { RetryPage } from '@/shared/retry-message'
import { ScreenMessage } from '@/shared/screen-message'
import { OpeningPriceFields } from './opening-price-fields'
import { type PriceInput, type PriceOutput, priceRules } from './opening-prices'
import { getPurchase, type Purchase, saveOpeningPrices } from './purchase-requests'

const texts = messages.openingMaterial
const formNames = {
  fabric: 'fabric_opening_prices',
  supply: 'supply_opening_prices',
} as const

export function OpeningPricesPage() {
  const client = useClient()
  const { purchaseId = '' } = useParams({ strict: false })
  const purchase = useQuery({
    queryKey: ['purchases', 'detail', purchaseId],
    queryFn: () => getPurchase(client, purchaseId),
  })

  if (purchase.data === undefined) {
    return purchase.isError ? (
      <RetryPage error={purchase.error} onRetry={() => purchase.refetch()} />
    ) : (
      <LoadingPage />
    )
  }
  const back = (
    <BackLink to="/purchases/$purchaseId" params={{ purchaseId }}>
      {purchase.data?.document_number ?? texts.fabricTitle}
    </BackLink>
  )
  if (!purchase.data?.can_price) {
    return (
      <ScreenMessage
        title={texts.pricesTitle}
        body={purchase.data ? messages.error.notAllowed : messages.settings.notFound}
        back={back}
      />
    )
  }
  return (
    <ScreenMessage title={texts.pricesTitle} back={back}>
      <PricesForm purchase={purchase.data} />
    </ScreenMessage>
  )
}

function PricesForm({ purchase }: { purchase: Purchase }) {
  const client = useClient()
  const navigate = useNavigate()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm<PriceInput, PriceOutput>
      target={{
        brandId: brand.id,
        formName: formNames[purchase.kind],
        recordId: purchase.id,
      }}
      rules={priceRules}
      labels={{ prices: texts.price }}
      load={async () => ({ prices: '' })}
      save={({ prices }, draft) => saveOpeningPrices(client, purchase.id, prices, draft)}
      onSaved={() =>
        navigate({
          to: '/purchases/$purchaseId',
          params: { purchaseId: purchase.id },
          replace: true,
        })
      }
    >
      {(form) => <OpeningPriceFields form={form} purchase={purchase} />}
    </DraftForm>
  )
}
