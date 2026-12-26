import { useMutation } from '@tanstack/react-query'
import { type ChangeEvent, useRef } from 'react'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ProductPhoto } from '@/shared/product-models/product-photo'
import { storePhoto } from '@/shared/product-models/store-photo'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

const texts = messages.workOrder

type SamplePhotoFieldProps = {
  orderId: string
  path: string | null
  onChange: (path: string | null) => void
}

export function SamplePhotoField({ orderId, path, onChange }: SamplePhotoFieldProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const input = useRef<HTMLInputElement>(null)
  const label = path ? texts.changePhoto : texts.addPhoto
  const store = useMutation({
    networkMode: 'always',
    mutationFn: (file: File) =>
      storePhoto(client, { brandId: brand.id, recordId: orderId }, file),
    onSuccess: (stored) => onChange(stored.path),
  })

  function choose({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0]
    target.value = ''
    if (file) store.mutate(file)
  }

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend className="mb-2 font-semibold">{texts.photo}</legend>
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label={label}
        className="hidden"
        onChange={choose}
      />
      {path ? (
        <ProductPhoto
          code={texts.photo}
          path={path}
          width="small"
          className="aspect-3/4 w-40 rounded-control"
          imageClassName="object-contain object-center"
        />
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          pending={store.isPending}
          onClick={() => input.current?.click()}
        >
          {label}
        </Button>
        {path ? (
          <Button
            variant="outline"
            disabled={store.isPending}
            onClick={() => onChange(null)}
          >
            {texts.removePhoto}
          </Button>
        ) : null}
      </div>
      <FormError error={store.error} />
    </fieldset>
  )
}
