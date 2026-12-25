import { useQueries } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { fabricName } from '@/shared/fabrics/fabric-names'
import { getFabric } from '@/shared/fabrics/fabric-queries'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import type { CuttingPreview } from './cutting-requests'
import type { CuttingForm } from './use-cutting-preview'
import { readUsedFabrics } from './used-fabrics'

const texts = messages.cutting

type ModelCodeFieldsProps = { form: CuttingForm; preview: CuttingPreview }

export function ModelCodeFields({ form, preview }: ModelCodeFieldsProps) {
  const client = useClient()
  const { register, watch, formState } = form
  const names = useQueries({
    queries: readUsedFabrics(watch('fabrics')).map(({ fabric_id }) => ({
      queryKey: ['fabrics', 'chosen', fabric_id],
      queryFn: () => getFabric(client, fabric_id),
    })),
    combine: (fabrics) =>
      fabrics.flatMap(({ data }) =>
        data ? [{ value: data.id, label: fabricName(data) }] : [],
      ),
  })
  const main = names.find(({ value }) => value === preview.fabric_id)?.label ?? ''

  return (
    <section
      aria-labelledby="model-code"
      className="flex min-w-0 flex-col gap-4 border-t pt-5"
    >
      <h2 id="model-code" className="font-extrabold text-xl">
        {texts.code}
      </h2>
      <p role="status" className="min-h-8 break-words font-extrabold text-2xl">
        {preview.code}
      </p>
      {names.length > 1 ? (
        <SelectField
          label={texts.mainFabric}
          choices={[
            {
              value: '',
              label: watch('main_fabric_id')
                ? texts.automatic
                : `${texts.automatic}: ${main}`,
            },
            ...names,
          ]}
          {...register('main_fabric_id')}
        />
      ) : null}
      <FormField
        label={texts.shortCode}
        hint={texts.shortCodeHint}
        placeholder={preview.fabric_short_code ?? ''}
        autoCapitalize="characters"
        autoComplete="off"
        maxLength={3}
        className="uppercase"
        error={formState.errors.short_code?.message}
        {...register('short_code')}
      />
    </section>
  )
}
