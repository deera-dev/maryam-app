import { messages } from '@/shared/messages'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { Sheet } from '@/shared/ui/sheet'
import { PhotoChooser } from './photo-chooser'
import type { Product } from './product-requests'

const texts = messages.product
const frameClasses = 'aspect-3/4 w-full rounded-control'

export function PhotoSheet({ product }: { product: Product }) {
  const { code, photo_path, can_edit_photo } = product
  const photo = (
    <ProductPhoto code={code} path={photo_path} width="small" className={frameClasses} />
  )

  if (photo_path === null) {
    return (
      <div className="flex w-32 shrink-0 flex-col gap-2 sm:w-40">
        {photo}
        {can_edit_photo ? <PhotoChooser product={product} /> : null}
      </div>
    )
  }
  return (
    <Sheet
      name="photo"
      title={code}
      trigger={
        <button
          type="button"
          aria-label={texts.seePhoto.replace('{code}', code)}
          className="press w-32 shrink-0 rounded-control outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 sm:w-40"
        >
          {photo}
        </button>
      }
    >
      {(close) => (
        <>
          <ProductPhoto
            code={code}
            path={photo_path}
            width="large"
            className={frameClasses}
            imageClassName="object-contain object-center"
          />
          {can_edit_photo ? <PhotoChooser product={product} onChanged={close} /> : null}
        </>
      )}
    </Sheet>
  )
}
