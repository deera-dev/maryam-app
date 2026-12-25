import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type ChangeEvent, useRef } from 'react'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { storePhoto } from '@/shared/product-models/store-photo'
import { refreshRecords } from '@/shared/records/refresh-records'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { type Product, setPhoto } from './product-requests'

const texts = messages.product

type PhotoChooserProps = { product: Product; onChanged?: () => void }

export function PhotoChooser({ product, onChanged }: PhotoChooserProps) {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()
  const input = useRef<HTMLInputElement>(null)
  const hasPhoto = product.photo_path !== null
  const label = hasPhoto ? texts.changePhoto : texts.addPhoto

  const change = useMutation({
    networkMode: 'always',
    mutationFn: async (file: File | null) => {
      if (!file) return setPhoto(client, product.id, null)
      const owner = { brandId: brand.id, recordId: product.id }
      const { photoId } = await storePhoto(client, owner, file)
      return setPhoto(client, product.id, photoId)
    },
    onSuccess: () => {
      onChanged?.()
      toast(messages.form.saved)
    },
    onSettled: () => refreshRecords(queryClient),
  })

  function choose({ target }: ChangeEvent<HTMLInputElement>) {
    const file = target.files?.[0]
    target.value = ''
    if (file) change.mutate(file)
  }

  return (
    <div className="flex flex-col gap-2.5">
      <input
        ref={input}
        type="file"
        accept="image/*"
        aria-label={label}
        className="hidden"
        onChange={choose}
      />
      <Button
        variant={hasPhoto ? 'default' : 'outline'}
        size={hasPhoto ? 'default' : 'sm'}
        className={hasPhoto ? undefined : 'px-3'}
        pending={change.isPending}
        onClick={() => input.current?.click()}
      >
        {label}
      </Button>
      {hasPhoto ? (
        <Button
          variant="outline"
          disabled={change.isPending}
          onClick={() => change.mutate(null)}
        >
          {texts.removePhoto}
        </Button>
      ) : null}
      <FormError error={change.error} />
    </div>
  )
}
