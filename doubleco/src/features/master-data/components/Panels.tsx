import {
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Factory,
  Package,
  Plus,
  Ruler,
  Shirt,
  SquareDashedKanban,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { useOrderSizes, useRemoveWageRate } from '@/features/master-data/api/mutations'
import type { Fabric, MasterData } from '@/features/master-data/api/schema'
import { useMasterDataUiStore } from '@/features/master-data/store'
import { EmptyState } from '@/shared/components/EmptyState'
import { Button } from '@/shared/components/ui/button'
import { describeError } from '@/shared/lib/error-messages'
import { formatIsoDate, formatRupiah } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'

function InactiveBadge() {
  return (
    <span className="shrink-0 rounded-full border bg-muted px-2 py-0.5 text-muted-foreground text-xs">
      Nonaktif
    </span>
  )
}

export function ProductsPanel({ data }: { data: MasterData }) {
  const openEditor = useMasterDataUiStore((state) => state.openEditor)
  const rateByCategory = new Map(
    data.wageRates.map((rate) => [rate.category, rate.current?.amount]),
  )

  if (data.products.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="Belum ada produk"
        description="Produk muncul sendiri setelah WO-nya dibuat."
      />
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {data.products.map((product) => {
        const rate = product.category ? rateByCategory.get(product.category) : undefined
        return (
          <li key={product.id}>
            <button
              type="button"
              onClick={() => openEditor({ kind: 'product', product })}
              className={cn(
                'surface interactive group flex w-full items-center gap-4 rounded-2xl p-4 text-left hover:bg-surface-hover',
                !product.isActive && 'opacity-60',
              )}
            >
              <span
                className={cn(
                  'flex size-11 shrink-0 items-center justify-center rounded-xl border font-semibold text-lg',
                  product.category
                    ? 'sheen-primary border-transparent text-primary-foreground'
                    : 'border-warning/40 border-dashed text-warning',
                )}
              >
                {product.category ?? '?'}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium font-mono text-sm">
                  {product.code}
                </span>
                <span
                  className={cn(
                    'block truncate text-muted-foreground text-xs',
                    !product.category && 'text-warning',
                  )}
                >
                  {product.category
                    ? `${rate ? formatRupiah(rate) : '—'}/potong`
                    : 'Kategori belum diisi'}
                </span>
              </span>
              {!product.isActive && <InactiveBadge />}
              <ChevronRight className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5" />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

export function PatternsPanel({ data }: { data: MasterData }) {
  if (data.patterns.length === 0) {
    return (
      <EmptyState
        icon={SquareDashedKanban}
        title="Belum ada kode pola"
        description="Kode pola muncul sendiri setelah diketik di WO."
      />
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {data.patterns.map((pattern) => (
        <li key={pattern.id} className="surface flex items-center gap-4 rounded-2xl p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-background/60 text-metal-200">
            <SquareDashedKanban className="size-4.5" />
          </span>
          <span className="truncate font-medium font-mono text-sm">{pattern.code}</span>
        </li>
      ))}
    </ul>
  )
}

const thousandsFormat = new Intl.NumberFormat('id-ID')
const formatThousands = (value: number) => thousandsFormat.format(value)

/** CMT luar: outside workshops that take sewing cards at their own S/M/L price, outside payroll. */
export function CmtsPanel({ data }: { data: MasterData }) {
  const openEditor = useMasterDataUiStore((state) => state.openEditor)

  if (data.cmts.length === 0) {
    return (
      <EmptyState
        icon={Factory}
        title="Belum ada CMT luar"
        description="Tambahkan CMT luar beserta kodenya. Nanti bisa dipilih saat scan setor kartu jahit."
        action={
          <Button type="button" onClick={() => openEditor({ kind: 'cmt', cmt: null })}>
            <Plus />
            Tambah CMT
          </Button>
        }
      />
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {data.cmts.map((cmt) => (
        <li key={cmt.id}>
          <button
            type="button"
            onClick={() => openEditor({ kind: 'cmt', cmt })}
            className={cn(
              'surface interactive group flex w-full items-center gap-4 rounded-2xl p-4 text-left hover:bg-surface-hover',
              !cmt.isActive && 'opacity-60',
            )}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-background/60 font-mono font-semibold text-sm">
              {cmt.code}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-sm">{cmt.name}</span>
              <span className="block truncate text-muted-foreground text-xs">
                S {formatThousands(cmt.rates.S)} · M {formatThousands(cmt.rates.M)} · L{' '}
                {formatThousands(cmt.rates.L)}
              </span>
            </span>
            {!cmt.isActive && <InactiveBadge />}
            <ChevronRight className="size-4 shrink-0 text-subtle-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
        </li>
      ))}
    </ul>
  )
}

function FabricCard({ fabric }: { fabric: Fabric }) {
  const openEditor = useMasterDataUiStore((state) => state.openEditor)
  const colors = fabric.series.flatMap((series) => series.colors)

  return (
    <li
      className={cn(
        'surface flex flex-col gap-3 rounded-2xl p-4',
        !fabric.isActive && 'opacity-60',
      )}
    >
      <button
        type="button"
        onClick={() => openEditor({ kind: 'fabric', fabric })}
        className="group flex items-center gap-3 text-left"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-border-strong bg-background/60 text-metal-200">
          <Shirt className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium text-sm">{fabric.name}</span>
            {fabric.code ? (
              <span className="shrink-0 rounded-md border px-1.5 font-mono text-muted-foreground text-xs">
                {fabric.code}
              </span>
            ) : (
              <span className="shrink-0 text-warning text-xs">kode belum diisi</span>
            )}
          </span>
          <span className="block text-muted-foreground text-xs">
            {colors.length > 0 ? `${colors.length} warna` : 'Warna belum dicatat'}
          </span>
        </span>
        {!fabric.isActive && <InactiveBadge />}
        <ChevronRight className="size-4 text-subtle-foreground transition-transform group-hover:translate-x-0.5" />
      </button>
      {colors.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {colors.map((color) => (
            <li
              key={color.id}
              className="rounded-full border bg-background/50 px-3 py-1 text-xs"
            >
              {color.name}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}

export function FabricsPanel({ data }: { data: MasterData }) {
  if (data.fabrics.length === 0) {
    return (
      <EmptyState
        icon={Shirt}
        title="Belum ada bahan"
        description="Bahan muncul sendiri setelah dipakai di WO atau diterima di aplikasi Maryam."
      />
    )
  }

  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {data.fabrics.map((fabric) => (
        <FabricCard key={fabric.id} fabric={fabric} />
      ))}
    </ul>
  )
}

export function SizesPanel({ data }: { data: MasterData }) {
  const openEditor = useMasterDataUiStore((state) => state.openEditor)
  const orderSizes = useOrderSizes()

  const move = (index: number, direction: -1 | 1) => {
    const ordered = [...data.sizes]
    const target = index + direction
    const current = ordered[index]
    const neighbour = ordered[target]
    if (!current || !neighbour) return
    ordered[index] = neighbour
    ordered[target] = current
    orderSizes.mutate(
      { ids: ordered.map((size) => size.id) },
      { onError: (error) => toast.error(describeError(error)) },
    )
  }

  if (data.sizes.length === 0) {
    return (
      <EmptyState
        icon={Ruler}
        title="Belum ada ukuran"
        description="Tambahkan ukuran seperti MIDI. Urutannya bisa diatur."
        action={
          <Button type="button" onClick={() => openEditor({ kind: 'size', size: null })}>
            <Plus />
            Tambah ukuran
          </Button>
        }
      />
    )
  }

  return (
    <ul className="grid gap-2 sm:max-w-xl">
      {data.sizes.map((size, index) => (
        <li
          key={size.id}
          className={cn(
            'surface flex items-center gap-2 rounded-2xl p-2 pl-4',
            !size.isActive && 'opacity-60',
          )}
        >
          <span className="w-6 font-mono text-subtle-foreground text-xs tabular-nums">
            {index + 1}
          </span>
          <button
            type="button"
            onClick={() => openEditor({ kind: 'size', size })}
            className="flex min-w-0 flex-1 items-center gap-2 py-2 text-left font-medium text-sm"
          >
            <span className="truncate">{size.name}</span>
            {!size.isActive && <InactiveBadge />}
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Naikkan ${size.name}`}
            disabled={index === 0 || orderSizes.isPending}
            onClick={() => move(index, -1)}
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Turunkan ${size.name}`}
            disabled={index === data.sizes.length - 1 || orderSizes.isPending}
            onClick={() => move(index, 1)}
          >
            <ArrowDown />
          </Button>
        </li>
      ))}
    </ul>
  )
}

export function WageRatesPanel({ data }: { data: MasterData }) {
  const removeRate = useRemoveWageRate()

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {data.wageRates.map((group) => (
        <section
          key={group.category}
          className="surface flex flex-col gap-5 rounded-3xl p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
                Kategori {group.category}
              </p>
              <p className="text-metal font-mono font-semibold text-3xl tabular-nums tracking-tight">
                {group.current ? formatRupiah(group.current.amount) : '—'}
              </p>
              <p className="text-muted-foreground text-xs">
                {group.current
                  ? `per potong · sejak ${formatIsoDate(group.current.effectiveFrom)}`
                  : 'Belum ada tarif'}
              </p>
            </div>
            <span className="sheen-primary flex size-10 items-center justify-center rounded-xl font-semibold text-primary-foreground">
              {group.category}
            </span>
          </div>
          <ul className="space-y-1.5 border-t pt-4">
            {group.history.map((rate) => (
              <li key={rate.id} className="flex items-center gap-3 text-sm">
                <span className="flex-1 text-muted-foreground">
                  {formatIsoDate(rate.effectiveFrom)}
                </span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(rate.amount)}
                </span>
                {rate.isCurrent && (
                  <span className="rounded-full border border-success/30 bg-success/10 px-2 py-0.5 text-success text-xs">
                    Berlaku
                  </span>
                )}
                {rate.isFuture && (
                  <button
                    type="button"
                    aria-label="Hapus tarif yang belum berlaku"
                    title="Tarif S, M, dan L di tanggal ini ikut dihapus"
                    onClick={() =>
                      removeRate.mutate(
                        { kind: 'wage_rate', id: rate.id },
                        {
                          onSuccess: () => toast.success('Tarif dihapus'),
                          onError: (error) => toast.error(describeError(error)),
                        },
                      )
                    }
                    className="flex size-7 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-hover hover:text-destructive"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
