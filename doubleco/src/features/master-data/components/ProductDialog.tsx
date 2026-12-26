import { useState } from 'react'
import { toast } from 'sonner'
import { useSaveProduct } from '@/features/master-data/api/mutations'
import type { Product, WageRateGroup } from '@/features/master-data/api/schema'
import { useMasterDataUiStore } from '@/features/master-data/store'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { describeError } from '@/shared/lib/error-messages'
import { formatRupiah } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'

export function ProductDialog({
  product,
  wageRates,
}: {
  product: Product
  wageRates: WageRateGroup[]
}) {
  const closeEditor = useMasterDataUiStore((state) => state.closeEditor)
  const saveProduct = useSaveProduct()
  const [category, setCategory] = useState(product.category)

  const save = () =>
    saveProduct.mutate(
      { id: product.id, category },
      {
        onSuccess: () => {
          toast.success('Kategori disimpan')
          closeEditor()
        },
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && closeEditor()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Kategori {product.code}</DialogTitle>
          <DialogDescription>
            Kategori kesulitan menentukan upah jahit per potong. Kartu yang belum dibayar
            ikut berubah.
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-2">
          {wageRates.map((rate) => (
            <button
              key={rate.category}
              type="button"
              aria-pressed={category === rate.category}
              onClick={() => setCategory(rate.category)}
              className={cn(
                'surface interactive flex flex-col items-center gap-0.5 rounded-2xl py-3',
                category === rate.category &&
                  'sheen-primary border-transparent text-primary-foreground',
              )}
            >
              <span className="font-semibold text-xl">{rate.category}</span>
              <span
                className={cn(
                  'font-mono text-muted-foreground text-xs tabular-nums',
                  category === rate.category && 'text-brand-50',
                )}
              >
                {rate.current ? formatRupiah(rate.current.amount) : '—'}
              </span>
            </button>
          ))}
        </div>
        {saveProduct.error && (
          <p role="alert" className="text-destructive text-sm">
            {describeError(saveProduct.error)}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="ghost" size="lg" onClick={closeEditor}>
            Batal
          </Button>
          <Button
            type="button"
            size="lg"
            disabled={category === product.category || saveProduct.isPending}
            onClick={save}
          >
            {saveProduct.isPending ? 'Menyimpan…' : 'Simpan'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
