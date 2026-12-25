import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { PickerRows } from '@/shared/list/picker-field'
import { messages } from '@/shared/messages'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { Sheet } from '@/shared/ui/sheet'
import { describePrices } from './describe-prices'
import {
  copyDetails,
  listProducts,
  type Product,
  type ProductRow,
} from './product-requests'

const texts = messages.product

function hasGaps(product: Product) {
  const { can_edit_photo, can_edit_prices, photo_path, prices } = product
  return (
    (can_edit_photo && photo_path === null) ||
    (can_edit_prices && prices.some(({ price }) => price === null))
  )
}

export function CopyDetails({ product }: { product: Product }) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const copy = useMutation({
    networkMode: 'always',
    mutationFn: (fromId: string) => copyDetails(client, product.id, fromId),
    onSuccess: () => toast(messages.form.saved),
    onSettled: () => refreshRecords(queryClient),
  })
  if (!hasGaps(product)) return null

  return (
    <div className="flex max-w-xl flex-col items-start gap-2.5">
      <Sheet
        name="copy-details"
        title={texts.copy}
        trigger={
          <Button variant="outline" size="sm" pending={copy.isPending}>
            {texts.copy}
          </Button>
        }
      >
        {(close) => (
          <>
            <p className="text-muted-foreground">{texts.copyHint}</p>
            <PickerRows
              title={texts.title}
              searchLabel={texts.search}
              queryKey={['products', brand.id, 'to-copy', product.id]}
              leaveOut={product.id}
              loadPage={(page) =>
                listProducts(client, brand.id, { ...page, sort: 'newest' })
              }
              onPick={({ id }) => {
                close()
                copy.mutate(id)
              }}
            >
              {(row) => <CodeToCopy product={row} />}
            </PickerRows>
          </>
        )}
      </Sheet>
      <FormError error={copy.error} />
    </div>
  )
}

function CodeToCopy({ product }: { product: ProductRow }) {
  const code = [product.code, product.period_label].filter(Boolean).join(' · ')
  return (
    <span className="flex w-full items-center gap-3">
      <ProductPhoto
        code=""
        path={product.photo_path}
        width="small"
        className="size-14 shrink-0 rounded-control"
      />
      <span className="flex min-w-0 flex-col gap-1">
        <span className="break-words font-bold">{code}</span>
        <span className="break-words text-muted-foreground">
          {describePrices(product.sizes) ?? texts.noPriceYet}
        </span>
      </span>
    </span>
  )
}
