import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, ImagePlus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { type FieldErrors, type UseFormReturn, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import {
  useCreateWorkOrder,
  useUpdateWorkOrder,
  useUploadWorkOrderPhoto,
  type WorkOrderPayload,
} from '@/features/work-orders/api/mutations'
import {
  useNumberPreview,
  useWorkOrderFormOptions,
} from '@/features/work-orders/api/queries'
import {
  type FormOptions,
  type WorkOrder,
  type WorkOrderFormInput,
  type WorkOrderFormValues,
  workOrderFormSchema,
} from '@/features/work-orders/api/schema'
import { cutterInitial, fabricCodeOf } from '@/features/work-orders/lib/product-code'
import { ChipToggleGroup } from '@/shared/components/ChipToggleGroup'
import { LabelChipPicker } from '@/shared/components/LabelChipPicker'
import { ListSkeleton } from '@/shared/components/ListSkeleton'
import { PageHeader } from '@/shared/components/PageHeader'
import { PhotoViewer } from '@/shared/components/PhotoViewer'
import { SegmentedControl } from '@/shared/components/SegmentedControl'
import { Button } from '@/shared/components/ui/button'
import { Combobox } from '@/shared/components/ui/combobox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/shared/components/ui/form'
import { Input } from '@/shared/components/ui/input'
import { Textarea } from '@/shared/components/ui/textarea'
import { describeError } from '@/shared/lib/error-messages'
import { focusFirstInvalid } from '@/shared/lib/focus-error'
import { todayIsoDate } from '@/shared/lib/format'
import { findByLabel, labelKey, normalizeLabel } from '@/shared/lib/labels'
import { cn } from '@/shared/lib/utils'
import { toAppError } from '@/shared/types/errors'

type WorkOrderForm = UseFormReturn<WorkOrderFormInput, unknown, WorkOrderFormValues>

const NEW_HINT = 'Belum ada di Master Data — otomatis ditambahkan saat WO disimpan'

/** Form order, so the summary reads top to bottom like the page. */
const FIELD_LABELS: Partial<Record<keyof WorkOrderFormInput, string>> = {
  cutter: 'Tukang potong',
  fabric: 'Bahan',
  fabricCode: 'Kode bahan',
  category: 'Kategori upah',
  pattern: 'Kode pola',
  combination: 'Kombinasi',
  sizes: 'Ukuran',
  changeNotes: 'Perubahannya',
  additionalInfo: 'Catatan',
  orderedOn: 'Tanggal WO',
}

/** Server rejections that belong to one field: shown under that field instead of at the bottom. */
const FIELD_ERRORS: Record<string, { field: keyof WorkOrderFormInput; message: string }> =
  {
    FABRIC_CODE_TAKEN: {
      field: 'fabricCode',
      message: 'Kode bahan sudah dipakai bahan lain',
    },
    PRODUCT_CATEGORY_MISSING: {
      field: 'category',
      message: 'Pilih kategori S, M, atau L',
    },
    FABRIC_COMBINATION_SAME: {
      field: 'combination',
      message: 'Kombinasi tidak boleh sama dengan bahan utama',
    },
    WORK_ORDER_SIZES_REQUIRED: { field: 'sizes', message: 'Pilih minimal satu ukuran' },
  }

function missingFields(errors: FieldErrors<WorkOrderFormInput>) {
  return Object.entries(FIELD_LABELS).flatMap(([name, label]) =>
    errors[name as keyof WorkOrderFormInput] ? [label] : [],
  )
}

function defaultsFor(workOrder: WorkOrder | null): WorkOrderFormInput {
  return {
    orderedOn: workOrder?.orderedOn ?? todayIsoDate(),
    fabricCode: workOrder ? fabricCodeOf(workOrder.productCode) : '',
    category: workOrder?.category ?? '',
    cutter: workOrder?.cutterName ?? '',
    pattern: workOrder?.patternCode ?? '',
    fabric: workOrder?.fabricName ?? '',
    combination: workOrder?.fabricCombination ?? '',
    changeStatus: workOrder?.changeStatus ?? 'follow_sample',
    changeNotes: workOrder?.changeNotes ?? '',
    additionalInfo: workOrder?.additionalInfo ?? '',
    sizes: workOrder?.sizes ?? [],
  }
}

function toPayload(values: WorkOrderFormValues): WorkOrderPayload {
  return {
    orderedOn: values.orderedOn,
    category: values.category,
    fabric: normalizeLabel(values.fabric),
    fabricCode: normalizeLabel(values.fabricCode) || null,
    cutter: normalizeLabel(values.cutter),
    pattern: values.pattern ? normalizeLabel(values.pattern) : null,
    combination: values.combination ? normalizeLabel(values.combination) : null,
    changeStatus: values.changeStatus,
    changeNotes: values.changeStatus === 'changed' ? values.changeNotes : null,
    additionalInfo: values.additionalInfo || null,
    sizes: values.sizes,
  }
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    // A card blurs its backdrop, which traps the suggestion list inside it: the card being typed in
    // is lifted above the cards after it.
    <section className="surface space-y-4 rounded-3xl p-5 focus-within:z-10 sm:p-6">
      <h2 className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
        {title}
      </h2>
      {children}
    </section>
  )
}

function useDebouncedValue(value: string, delay = 400) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])
  return debounced
}

/** The number comes from Maryam: cutter initial, the cutter's next number, and the fabric code. */
function ProductCodeBuilder({
  form,
  options,
  workOrder,
}: FieldsProps & { workOrder: WorkOrder | null }) {
  const cutter = useDebouncedValue(form.watch('cutter'))
  const fabric = useDebouncedValue(form.watch('fabric'))
  const fabricCode = form.watch('fabricCode')
  const typedCode = useDebouncedValue(fabricCode)
  const preview = useNumberPreview({
    ...(workOrder ? { id: workOrder.id } : {}),
    cutter,
    fabric,
    fabricCode: typedCode,
  })
  const number = preview.data?.number ?? null
  const fabricMatch = findByLabel(options.fabrics, fabric, (candidate) => candidate.name)
  const isFilled = cutter !== '' && fabric !== ''

  return (
    <div
      className={cn(
        'space-y-3 rounded-2xl border p-4',
        number ? 'border-brand-400/40 bg-brand-500/10' : 'border-dashed',
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-muted-foreground text-xs">
            Nomor WO & kode produk · otomatis
          </p>
          <p className="truncate font-mono font-semibold text-lg tracking-tight">
            {number ??
              `${cutterInitial(cutter) || '?'}-…-${fabricCode.toUpperCase() || '???'}`}
          </p>
        </div>
        <FormField
          control={form.control}
          name="fabricCode"
          render={({ field }) => (
            <FormItem className="w-24 shrink-0 gap-1">
              <FormControl>
                <Input
                  {...field}
                  maxLength={3}
                  autoCapitalize="characters"
                  autoComplete="off"
                  placeholder="VCS"
                  aria-label="Kode bahan"
                  className="h-12 text-center font-mono uppercase placeholder:normal-case"
                />
              </FormControl>
              <p className="text-center text-subtle-foreground text-xs leading-tight">
                kode bahan
              </p>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
      <p className="text-muted-foreground text-xs">
        {number || !isFilled
          ? 'Nomornya lanjut dari potongan terakhir tukang potong ini.'
          : 'Nomornya muncul setelah WO disimpan.'}
      </p>
      <FabricCodeHint fabric={fabricMatch} code={fabricCode} />
    </div>
  )
}

function CategoryField({ form }: { form: WorkOrderForm }) {
  const category = form.watch('category')

  return (
    <FormField
      control={form.control}
      name="category"
      render={({ fieldState }) => (
        <FormItem>
          <FormLabel>Kategori upah</FormLabel>
          <ChipToggleGroup
            invalid={fieldState.invalid}
            label="Kategori upah"
            options={['S', 'M', 'L'].map((value) => ({ id: value, label: value }))}
            selected={category === '' ? [] : [category]}
            onChange={(selected) => {
              const value = selected.at(-1)
              form.setValue(
                'category',
                value === 'S' || value === 'M' || value === 'L' ? value : '',
                { shouldValidate: true },
              )
            }}
          />
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function DateField({ form }: { form: WorkOrderForm }) {
  return (
    <FormField
      control={form.control}
      name="orderedOn"
      render={({ field }) => (
        <FormItem>
          <FormLabel>Tanggal WO</FormLabel>
          <FormControl>
            <Input type="date" max={todayIsoDate()} className="h-12" {...field} />
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  )
}

function FabricCodeHint({
  fabric,
  code,
}: {
  fabric: FormOptions['fabrics'][number] | undefined
  code: string
}) {
  if (labelKey(code) === '') return null
  if (!fabric?.code) {
    return (
      <p className="text-brand-200 text-xs">
        Kode bahan {code.toUpperCase()} disimpan untuk{' '}
        {fabric ? fabric.name : 'bahan baru ini'} di Master Data.
      </p>
    )
  }
  if (labelKey(fabric.code) !== labelKey(code)) {
    return (
      <p className="text-muted-foreground text-xs">
        Kode bahan {fabric.name} di Master Data: {fabric.code}. Yang ini hanya untuk
        produk ini.
      </p>
    )
  }
  return null
}

/** Optional sample photo picked on the new-WO form; uploaded right after the WO is created. */
function PhotoPicker({
  file,
  onChange,
}: {
  file: File | null
  onChange: (file: File | null) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<string | null>(null)

  useEffect(() => {
    if (!file) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  return (
    <div className="space-y-2">
      <p className="font-medium text-sm">Foto sampel (opsional)</p>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(event) => {
          onChange(event.target.files?.[0] ?? null)
          event.target.value = ''
        }}
      />
      {preview ? (
        <div className="flex items-center gap-3 rounded-2xl border bg-background/40 p-3">
          <div className="size-20 shrink-0 overflow-hidden rounded-xl">
            <PhotoViewer src={preview} alt="Pratinjau foto sampel">
              <img
                src={preview}
                alt="Pratinjau foto sampel"
                className="size-full object-cover"
              />
            </PhotoViewer>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus />
              Ganti
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
            >
              <X />
              Hapus
            </Button>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="h-12 w-full"
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus />
          Pilih atau foto sampel
        </Button>
      )}
      <p className="text-muted-foreground text-xs">
        Ikut tercetak di kartu WO. Bisa juga ditambah nanti.
      </p>
    </div>
  )
}

interface FieldsProps {
  form: WorkOrderForm
  options: FormOptions
}

function FormFields({
  form,
  options,
  workOrder,
  photo,
  onPhotoChange,
}: {
  form: WorkOrderForm
  options: FormOptions
  workOrder: WorkOrder | null
  photo: File | null
  onPhotoChange: (file: File | null) => void
}) {
  const fabric = form.watch('fabric')
  const changeStatus = form.watch('changeStatus')
  const sizes = form.watch('sizes')
  const fabricOptions = options.fabrics.map((candidate) => ({
    label: candidate.name,
    ...(candidate.code ? { hint: `kode ${candidate.code}` } : {}),
  }))

  const onFabricChange = (value: string) => {
    if (labelKey(value) === labelKey(fabric)) {
      form.setValue('fabric', value)
      return
    }
    const match = findByLabel(options.fabrics, value, (candidate) => candidate.name)
    form.setValue('fabric', value, { shouldValidate: form.formState.isSubmitted })
    if (match?.code && !form.getFieldState('fabricCode').isDirty) {
      form.setValue('fabricCode', match.code, {
        shouldValidate: form.formState.isSubmitted,
      })
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Section title="Produk">
        <FormField
          control={form.control}
          name="cutter"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tukang potong</FormLabel>
              <FormControl>
                <Combobox
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Ketik nama"
                  options={options.cutters.map((candidate) => ({
                    label: candidate.name,
                    hint: `huruf ${cutterInitial(candidate.name)}`,
                  }))}
                  newHint={NEW_HINT}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="fabric"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bahan</FormLabel>
              <FormControl>
                <Combobox
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onValueChange={onFabricChange}
                  onBlur={field.onBlur}
                  placeholder="Mis. BLACK SWAN"
                  options={fabricOptions}
                  newHint={NEW_HINT}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <ProductCodeBuilder form={form} options={options} workOrder={workOrder} />
        <CategoryField form={form} />
        <FormField
          control={form.control}
          name="pattern"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Kode pola (opsional)</FormLabel>
              <FormControl>
                <Combobox
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Mis. P-133"
                  className="font-mono"
                  options={options.patterns.map((pattern) => ({ label: pattern.code }))}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </Section>

      <Section title="Kombinasi & ukuran">
        <FormField
          control={form.control}
          name="combination"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Kombinasi · bahan polos (opsional)</FormLabel>
              <FormControl>
                <Combobox
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="Mis. ORB"
                  options={fabricOptions.filter(
                    (option) => labelKey(option.label) !== labelKey(fabric),
                  )}
                  newHint={NEW_HINT}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="sizes"
          render={({ fieldState }) => (
            <FormItem>
              <FormLabel>Ukuran</FormLabel>
              <LabelChipPicker
                label="Ukuran"
                options={options.sizes.map((size) => size.name)}
                selected={sizes}
                onChange={(value) =>
                  form.setValue('sizes', value, { shouldValidate: fieldState.invalid })
                }
                addPlaceholder="Ukuran lain, mis. JUMBO"
                invalid={fieldState.invalid}
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <p className="rounded-2xl border border-dashed px-4 py-3 text-muted-foreground text-sm">
          Setelah dipotong, jumlah iketan per ukuran diisi di halaman WO → Hasil potong.
        </p>
      </Section>

      <Section title="Perubahan dari sampel">
        <SegmentedControl
          label="Status perubahan"
          value={changeStatus}
          onChange={(value) => {
            form.setValue('changeStatus', value, { shouldValidate: true })
            // Details usually come from the cutter: start from that, edit when known.
            if (value === 'changed' && form.getValues('changeNotes').trim() === '') {
              form.setValue('changeNotes', 'Hubungi tukang potong', {
                shouldValidate: true,
              })
            }
          }}
          options={[
            { value: 'follow_sample', label: 'Tidak ada (ikut sampel)' },
            { value: 'changed', label: 'Ada perubahan' },
          ]}
          className="w-fit max-w-full"
        />
        {changeStatus === 'changed' && (
          <FormField
            control={form.control}
            name="changeNotes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Perubahannya</FormLabel>
                <FormControl>
                  <Textarea
                    placeholder="Mis. bentuk dada model B, list tetap"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
      </Section>

      <Section title="Info lanjutan">
        {!workOrder && <PhotoPicker file={photo} onChange={onPhotoChange} />}
        <FormField
          control={form.control}
          name="additionalInfo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Catatan di kartu (opsional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Kosongkan bila tidak ada" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DateField form={form} />
      </Section>
    </div>
  )
}

export function WorkOrderForm({ workOrder }: { workOrder: WorkOrder | null }) {
  const navigate = useNavigate()
  const options = useWorkOrderFormOptions()
  const createWorkOrder = useCreateWorkOrder()
  const updateWorkOrder = useUpdateWorkOrder()
  const uploadPhoto = useUploadWorkOrderPhoto()
  const [photo, setPhoto] = useState<File | null>(null)
  const [focusRequest, setFocusRequest] = useState(0)
  const formRef = useRef<HTMLFormElement>(null)
  const form = useForm<WorkOrderFormInput, unknown, WorkOrderFormValues>({
    resolver: zodResolver(workOrderFormSchema),
    defaultValues: defaultsFor(workOrder),
    shouldFocusError: false,
  })

  // Waits for every error to render (react-hook-form publishes schema errors after onInvalid),
  // so the scroll lands on the first missing field in page order.
  useEffect(() => {
    if (focusRequest === 0) return
    const timer = window.setTimeout(() => focusFirstInvalid(formRef.current), 50)
    return () => window.clearTimeout(timer)
  }, [focusRequest])
  const focusError = () => setFocusRequest((count) => count + 1)

  const isSaving =
    createWorkOrder.isPending || updateWorkOrder.isPending || uploadPhoto.isPending
  const saveError = createWorkOrder.error ?? updateWorkOrder.error
  const fieldError =
    saveError?.kind === 'business' ? FIELD_ERRORS[saveError.code] : undefined
  const missing = form.formState.isSubmitted ? missingFields(form.formState.errors) : []

  const handleError = (error: { kind: string; code?: string }) => {
    const target =
      error.kind === 'business' && error.code ? FIELD_ERRORS[error.code] : undefined
    if (!target) return
    form.setError(target.field, { message: target.message })
    focusError()
  }

  const create = (values: WorkOrderFormValues) =>
    createWorkOrder.mutate(toPayload(values), {
      onSuccess: async ({ id }) => {
        toast.success('WO dibuat')
        if (photo) {
          await uploadPhoto
            .mutateAsync({ id, file: photo })
            .catch(() => toast.error('Foto gagal diunggah. Unggah ulang di halaman WO.'))
        }
        navigate({ to: '/work-order/$id', params: { id } })
      },
      onError: handleError,
    })

  const save = (values: WorkOrderFormValues) => {
    if (!workOrder) return create(values)
    updateWorkOrder.mutate(
      { id: workOrder.id, ...toPayload(values) },
      {
        onSuccess: () => {
          toast.success('Perubahan disimpan')
          navigate({ to: '/work-order/$id', params: { id: workOrder.id } })
        },
        onError: handleError,
      },
    )
  }

  const onSubmit = form.handleSubmit(save, focusError)

  return (
    <div className="space-y-6 pb-24">
      <Button asChild variant="ghost" size="sm" className="-ml-2 text-muted-foreground">
        <Link
          to={workOrder ? '/work-order/$id' : '/work-order'}
          params={workOrder ? { id: workOrder.id } : undefined}
        >
          <ArrowLeft />
          {workOrder ? workOrder.number : 'Work Order'}
        </Link>
      </Button>
      <PageHeader
        eyebrow="Work Order"
        title={workOrder ? `Ubah ${workOrder.number}` : 'WO baru'}
        description="Diisi sekali, otomatis dipakai di kartu WO, kartu jahit, dan THP."
      />
      {options.isPending ? (
        <ListSkeleton rows={4} />
      ) : options.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {describeError(toAppError(options.error))}
        </p>
      ) : (
        <Form {...form}>
          <form
            ref={formRef}
            onSubmit={onSubmit}
            noValidate
            className="stagger-1 animate-rise space-y-4"
          >
            <FormFields
              form={form}
              options={options.data}
              workOrder={workOrder}
              photo={photo}
              onPhotoChange={setPhoto}
            />
            {saveError && !fieldError && (
              <p role="alert" className="text-destructive text-sm">
                {describeError(saveError)}
              </p>
            )}
            <div className="action-bar hide-with-keyboard sticky bottom-28 z-20 flex flex-wrap items-center justify-end gap-2 rounded-2xl border p-3 lg:bottom-4">
              {missing.length > 0 && (
                <p
                  role="alert"
                  className="mr-auto basis-full text-destructive text-sm sm:basis-auto"
                >
                  Lengkapi dulu: {missing.join(', ')}
                </p>
              )}
              <Button asChild type="button" variant="ghost" size="lg">
                <Link
                  to={workOrder ? '/work-order/$id' : '/work-order'}
                  params={workOrder ? { id: workOrder.id } : undefined}
                >
                  Batal
                </Link>
              </Button>
              <Button type="submit" size="lg" disabled={isSaving}>
                {isSaving ? 'Menyimpan…' : workOrder ? 'Simpan perubahan' : 'Buat WO'}
              </Button>
            </div>
          </form>
        </Form>
      )}
    </div>
  )
}
