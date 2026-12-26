import { Download, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import {
  useSaveCmt,
  useSaveFabric,
  useSaveSize,
} from '@/features/master-data/api/mutations'
import { useMasterData } from '@/features/master-data/api/queries'
import type {
  Cmt,
  Fabric,
  FabricColor,
  FabricSeries,
  MasterData,
  Size,
} from '@/features/master-data/api/schema'
import { NamedItemDialog } from '@/features/master-data/components/NamedItemDialog'
import {
  CmtsPanel,
  FabricsPanel,
  PatternsPanel,
  ProductsPanel,
  SizesPanel,
  WageRatesPanel,
} from '@/features/master-data/components/Panels'
import { ProductDialog } from '@/features/master-data/components/ProductDialog'
import { WageRateDialog } from '@/features/master-data/components/WageRateDialog'
import { type MasterDataTab, useMasterDataUiStore } from '@/features/master-data/store'
import { EmptyState } from '@/shared/components/EmptyState'
import { ListSkeleton } from '@/shared/components/ListSkeleton'
import { PageHeader } from '@/shared/components/PageHeader'
import { Pagination, paginate, usePageFor } from '@/shared/components/Pagination'
import { SegmentedControl } from '@/shared/components/SegmentedControl'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { Label } from '@/shared/components/ui/label'
import { downloadCsv } from '@/shared/lib/csv'
import { describeError } from '@/shared/lib/error-messages'
import { todayIsoDate } from '@/shared/lib/format'
import { labelKey } from '@/shared/lib/labels'
import { toAppError } from '@/shared/types/errors'

const addLabels: Partial<Record<MasterDataTab, string>> = {
  sizes: 'Ukuran',
  cmts: 'CMT',
  wages: 'Tarif',
}

interface FabricExportRow {
  fabric: Fabric
  series: FabricSeries | null
  color: FabricColor | null
}

function exportTab(tab: MasterDataTab, data: MasterData) {
  const date = todayIsoDate()
  switch (tab) {
    case 'products':
      return downloadCsv(`produk-${date}.csv`, data.products, [
        { header: 'Kode produk', value: (row) => row.code },
        { header: 'Kategori', value: (row) => row.category },
        { header: 'Aktif', value: (row) => (row.isActive ? 'Ya' : 'Tidak') },
      ])
    case 'patterns':
      return downloadCsv(`kode-pola-${date}.csv`, data.patterns, [
        { header: 'Kode pola', value: (row) => row.code },
        { header: 'Aktif', value: (row) => (row.isActive ? 'Ya' : 'Tidak') },
      ])
    case 'fabrics':
      return downloadCsv(
        `bahan-warna-${date}.csv`,
        data.fabrics.flatMap((fabric): FabricExportRow[] =>
          fabric.series.length === 0
            ? [{ fabric, series: null, color: null }]
            : fabric.series.flatMap((series): FabricExportRow[] =>
                series.colors.length === 0
                  ? [{ fabric, series, color: null }]
                  : series.colors.map((color) => ({ fabric, series, color })),
              ),
        ),
        [
          { header: 'Bahan', value: (row) => row.fabric.name },
          { header: 'Kode bahan', value: (row) => row.fabric.code },
          { header: 'Warna', value: (row) => row.color?.name ?? null },
          {
            header: 'Bahan aktif',
            value: (row) => (row.fabric.isActive ? 'Ya' : 'Tidak'),
          },
        ],
      )
    case 'sizes':
      return downloadCsv(`ukuran-${date}.csv`, data.sizes, [
        { header: 'Urutan', value: (row) => row.sortOrder },
        { header: 'Ukuran', value: (row) => row.name },
        { header: 'Aktif', value: (row) => (row.isActive ? 'Ya' : 'Tidak') },
      ])
    case 'cmts':
      return downloadCsv(`cmt-luar-${date}.csv`, data.cmts, [
        { header: 'Kode', value: (row) => row.code },
        { header: 'Nama CMT', value: (row) => row.name },
        { header: 'Aktif', value: (row) => (row.isActive ? 'Ya' : 'Tidak') },
      ])
    case 'wages':
      return downloadCsv(
        `tarif-upah-${date}.csv`,
        data.wageRates.flatMap((group) =>
          group.history.map((rate) => ({ category: group.category, rate })),
        ),
        [
          { header: 'Kategori', value: (row) => row.category },
          { header: 'Upah per potong', value: (row) => row.rate.amount },
          { header: 'Berlaku mulai', value: (row) => row.rate.effectiveFrom },
        ],
      )
  }
}

function FabricEditor({ fabric }: { fabric: Fabric }) {
  const closeEditor = useMasterDataUiStore((state) => state.closeEditor)
  const saveFabric = useSaveFabric()
  const [code, setCode] = useState(fabric.code ?? '')
  const [codeError, setCodeError] = useState<string | null>(null)

  return (
    <NamedItemDialog
      title={`Ubah ${fabric.name}`}
      description="Warnanya diisi saat bahan diterima, di aplikasi Maryam."
      nameLabel="Nama bahan"
      placeholder="BLACK SWAN"
      initialName={fabric.name}
      initialActive={fabric.isActive}
      isSaving={saveFabric.isPending}
      saveError={saveFabric.error}
      onClose={closeEditor}
      onSave={(values) => {
        const cleanCode = code.trim().toUpperCase()
        if (!/^[A-Z]{3}$/.test(cleanCode)) {
          setCodeError('Isi 3 huruf')
          return
        }
        saveFabric.mutate(
          { id: fabric.id, code: cleanCode, ...values },
          {
            onSuccess: () => {
              toast.success('Bahan diperbarui')
              closeEditor()
            },
          },
        )
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="fabric-code">Kode bahan</Label>
        <Input
          id="fabric-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setCodeError(null)
          }}
          maxLength={3}
          aria-invalid={codeError !== null}
          placeholder="Mis. BLS"
          autoCapitalize="characters"
          className="h-12 font-mono uppercase placeholder:normal-case"
        />
        {codeError ? (
          <p className="text-destructive text-xs">{codeError}</p>
        ) : (
          <p className="text-muted-foreground text-xs">
            Dipakai di kode produk, mis. W-133-<span className="font-mono">BLS</span>.
          </p>
        )}
      </div>
    </NamedItemDialog>
  )
}

const cmtThousands = new Intl.NumberFormat('id-ID')

function CmtEditor({ cmt }: { cmt: Cmt | null }) {
  const closeEditor = useMasterDataUiStore((state) => state.closeEditor)
  const saveCmt = useSaveCmt()
  const [code, setCode] = useState(cmt?.code ?? '')
  const [codeError, setCodeError] = useState<string | null>(null)
  const [rates, setRates] = useState(() => ({
    S: cmt?.rates.S ? cmtThousands.format(cmt.rates.S) : '',
    M: cmt?.rates.M ? cmtThousands.format(cmt.rates.M) : '',
    L: cmt?.rates.L ? cmtThousands.format(cmt.rates.L) : '',
  }))
  const [ratesError, setRatesError] = useState<string | null>(null)
  const rateOf = (text: string) => Number(text.replace(/\D/g, '') || 0)

  return (
    <NamedItemDialog
      title={cmt ? `Ubah ${cmt.name}` : 'Tambah CMT luar'}
      description="CMT luar bisa mengambil kartu jahit dengan harga S/M/L-nya sendiri. Tidak masuk gajian Sabtu; namanya tercetak di THP."
      nameLabel="Nama CMT"
      placeholder="Mis. CMT ABADI"
      initialName={cmt?.name ?? ''}
      initialActive={cmt?.isActive ?? true}
      isSaving={saveCmt.isPending}
      saveError={saveCmt.error}
      onClose={closeEditor}
      onSave={(values) => {
        const cleanCode = code.trim().toUpperCase()
        if (cleanCode === '') {
          setCodeError('Isi kode CMT')
          return
        }
        const parsed = { S: rateOf(rates.S), M: rateOf(rates.M), L: rateOf(rates.L) }
        if (parsed.S === 0 || parsed.M === 0 || parsed.L === 0) {
          setRatesError('Isi harga S, M, dan L')
          return
        }
        saveCmt.mutate(
          { id: cmt?.id ?? null, code: cleanCode, rates: parsed, ...values },
          {
            onSuccess: () => {
              toast.success(cmt ? 'CMT diperbarui' : `${values.name} ditambahkan`)
              closeEditor()
            },
            onError: (error) =>
              error.kind === 'business' &&
              error.code === 'DUPLICATE' &&
              setCodeError('Kode sudah dipakai CMT lain'),
          },
        )
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="cmt-code">Kode CMT</Label>
        <Input
          id="cmt-code"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setCodeError(null)
          }}
          placeholder="Mis. C1"
          autoCapitalize="characters"
          aria-invalid={codeError !== null}
          className="h-12 font-mono uppercase placeholder:normal-case"
        />
        {codeError ? (
          <p className="text-destructive text-xs">{codeError}</p>
        ) : (
          <p className="text-muted-foreground text-xs">
            Ditulis di kartu jahit dan tercetak di THP, mis.{' '}
            <span className="font-mono">C1</span>.
          </p>
        )}
      </div>
      <fieldset className="space-y-2">
        <legend className="font-medium text-sm">Harga per pcs</legend>
        <div className="grid grid-cols-3 gap-2">
          {(['S', 'M', 'L'] as const).map((category) => (
            <div key={category} className="space-y-1">
              <Label
                htmlFor={`cmt-rate-${category}`}
                className="text-muted-foreground text-xs"
              >
                Kategori {category}
              </Label>
              <Input
                id={`cmt-rate-${category}`}
                inputMode="numeric"
                value={rates[category]}
                onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, '')
                  setRates((current) => ({
                    ...current,
                    [category]: digits === '' ? '' : cmtThousands.format(Number(digits)),
                  }))
                  setRatesError(null)
                }}
                placeholder="0"
                aria-invalid={ratesError !== null && rateOf(rates[category]) === 0}
                className="h-12 font-mono tabular-nums"
              />
            </div>
          ))}
        </div>
        {ratesError ? (
          <p className="text-destructive text-xs">{ratesError}</p>
        ) : (
          <p className="text-muted-foreground text-xs">
            Kartu yang diambil CMT ini otomatis memakai harga sesuai kategori WO-nya.
          </p>
        )}
      </fieldset>
    </NamedItemDialog>
  )
}

function SizeEditor({ size }: { size: Size | null }) {
  const closeEditor = useMasterDataUiStore((state) => state.closeEditor)
  const saveSize = useSaveSize()

  return (
    <NamedItemDialog
      title={size ? `Ubah ${size.name}` : 'Tambah ukuran'}
      description="Urutan ukuran bisa diatur dengan tombol panah di daftar."
      nameLabel="Nama ukuran"
      placeholder="MIDI"
      initialName={size?.name ?? ''}
      initialActive={size?.isActive ?? true}
      isSaving={saveSize.isPending}
      saveError={saveSize.error}
      onClose={closeEditor}
      onSave={(values, onDuplicate) =>
        saveSize.mutate(
          { id: size?.id ?? null, ...values },
          {
            onSuccess: () => {
              toast.success(size ? 'Ukuran diperbarui' : `${values.name} ditambahkan`)
              closeEditor()
            },
            onError: (error) =>
              error.kind === 'business' && error.code === 'DUPLICATE' && onDuplicate(),
          },
        )
      }
    />
  )
}

function Editors({ data }: { data: MasterData }) {
  const editor = useMasterDataUiStore((state) => state.editor)
  switch (editor.kind) {
    case 'product':
      return <ProductDialog product={editor.product} wageRates={data.wageRates} />
    case 'fabric':
      return <FabricEditor fabric={editor.fabric} />
    case 'size':
      return <SizeEditor size={editor.size} />
    case 'cmt':
      return <CmtEditor cmt={editor.cmt} />
    case 'wage_rate':
      return <WageRateDialog />
    case 'closed':
      return null
  }
}

const searchPlaceholders: Record<string, string> = {
  products: 'Cari kode / nama produk',
  patterns: 'Cari kode pola',
  fabrics: 'Cari bahan, kode, atau warna',
}

const PAGE_SIZE = { products: 30, patterns: 30, fabrics: 18 } as const

/** Filters the active tab by the search box and cuts it to one page; other tabs pass through. */
function searchTab(data: MasterData, tab: string, search: string, page: number) {
  const needle = labelKey(search)
  const matches = (...values: (string | null | undefined)[]) =>
    needle === '' || values.some((value) => value && labelKey(value).includes(needle))
  if (tab === 'products') {
    const items = data.products.filter((product) => matches(product.code, product.name))
    return {
      data: { ...data, products: paginate(items, page, PAGE_SIZE.products) },
      total: items.length,
      pageSize: PAGE_SIZE.products,
    }
  }
  if (tab === 'patterns') {
    const items = data.patterns.filter((pattern) => matches(pattern.code, pattern.notes))
    return {
      data: { ...data, patterns: paginate(items, page, PAGE_SIZE.patterns) },
      total: items.length,
      pageSize: PAGE_SIZE.patterns,
    }
  }
  if (tab === 'fabrics') {
    const items = data.fabrics.filter((fabric) =>
      matches(
        fabric.name,
        fabric.code,
        ...fabric.series.flatMap((series) => series.colors.map((color) => color.name)),
      ),
    )
    return {
      data: { ...data, fabrics: paginate(items, page, PAGE_SIZE.fabrics) },
      total: items.length,
      pageSize: PAGE_SIZE.fabrics,
    }
  }
  return null
}

export function MasterDataPage() {
  const tab = useMasterDataUiStore((state) => state.tab)
  const setTab = useMasterDataUiStore((state) => state.setTab)
  const openEditor = useMasterDataUiStore((state) => state.openEditor)
  const masterData = useMasterData()
  const data = masterData.data
  const [search, setSearch] = useState('')
  const [page, setPage] = usePageFor(`${tab}|${search}`)
  const isSearchable = tab === 'products' || tab === 'patterns' || tab === 'fabrics'
  const view = data ? searchTab(data, tab, search, page) : null

  const add = () => {
    switch (tab) {
      case 'sizes':
        return openEditor({ kind: 'size', size: null })
      case 'cmts':
        return openEditor({ kind: 'cmt', cmt: null })
      case 'wages':
        return openEditor({ kind: 'wage_rate' })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Data"
        title="Master Data"
        description="Produk, kode pola, bahan & warna, ukuran, dan tarif upah. Produk dan kode pola baru muncul sendiri dari WO."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => data && exportTab(tab, data)}
              disabled={!data}
            >
              <Download />
              Export
            </Button>
            {addLabels[tab] && (
              <Button type="button" onClick={add}>
                <Plus />
                {addLabels[tab]}
              </Button>
            )}
          </>
        }
      />

      <SegmentedControl
        label="Jenis master data"
        value={tab}
        onChange={setTab}
        className="stagger-1 w-fit max-w-full animate-rise"
        options={[
          { value: 'products', label: 'Produk', count: data?.products.length },
          { value: 'patterns', label: 'Pola', count: data?.patterns.length },
          { value: 'fabrics', label: 'Bahan & warna', count: data?.fabrics.length },
          { value: 'sizes', label: 'Ukuran', count: data?.sizes.length },
          { value: 'cmts', label: 'CMT luar', count: data?.cmts.length },
          { value: 'wages', label: 'Tarif upah' },
        ]}
      />

      {isSearchable && (
        <div className="relative sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={searchPlaceholders[tab]}
            aria-label="Cari master data"
            className="h-11 pl-10"
          />
        </div>
      )}

      {masterData.isPending ? (
        <ListSkeleton />
      ) : masterData.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {describeError(toAppError(masterData.error))}
        </p>
      ) : (
        <div key={tab} className="stagger-2 animate-rise space-y-4">
          {view && view.total === 0 && search.trim() !== '' ? (
            <EmptyState
              icon={Search}
              title="Tidak ditemukan"
              description={`Tidak ada yang cocok dengan "${search.trim()}".`}
            />
          ) : (
            <>
              {tab === 'products' && (
                <ProductsPanel data={view?.data ?? masterData.data} />
              )}
              {tab === 'patterns' && (
                <PatternsPanel data={view?.data ?? masterData.data} />
              )}
              {tab === 'fabrics' && <FabricsPanel data={view?.data ?? masterData.data} />}
              {tab === 'sizes' && <SizesPanel data={masterData.data} />}
              {tab === 'cmts' && <CmtsPanel data={masterData.data} />}
              {tab === 'wages' && <WageRatesPanel data={masterData.data} />}
            </>
          )}
          {view && isSearchable && (
            <Pagination
              page={page}
              pageSize={view.pageSize}
              total={view.total}
              onChange={setPage}
            />
          )}
        </div>
      )}

      {data && <Editors data={data} />}
    </div>
  )
}
