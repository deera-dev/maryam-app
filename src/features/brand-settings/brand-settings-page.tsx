import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { RecordHistory } from '@/shared/history/record-history'
import { messages } from '@/shared/messages'
import { BackLink, RoleOnly } from '@/shared/records/role-only'
import { ScreenHeader } from '@/shared/screen-header'
import { ColorField } from '@/shared/ui/color-field'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { Tabs } from '@/shared/ui/tabs'
import { TextAreaField } from '@/shared/ui/text-area-field'
import { settingsHistoryTables } from './settings-history'
import { loadSettings, saveSettings } from './settings-requests'
import { settingsRules } from './settings-rules'

const texts = messages.brandSettings

const labels = {
  name: texts.name,
  primary_color: texts.color,
  address: texts.address,
  whatsapp_number: texts.whatsapp,
  document_footer: texts.footer,
  session_timeout_minutes: texts.idle,
  sewing_day_limit: texts.sewingDays,
  delivery_note_prefix: texts.deliveryNote,
  receipt_prefix: texts.receipt,
  payment_slip_prefix: texts.paymentSlip,
  purchase_prefix: texts.purchase,
  stock_count_prefix: texts.stockCount,
  finishing_batch_prefix: texts.finishingBatch,
}

const prefixes = [
  'delivery_note_prefix',
  'receipt_prefix',
  'payment_slip_prefix',
  'purchase_prefix',
  'stock_count_prefix',
  'finishing_batch_prefix',
] as const

const idleChoices = Object.entries(texts.idleChoices)
  .map(([value, label]) => ({ value, label }))
  .sort((first, second) => Number(first.value) - Number(second.value))

export function BrandSettingsPage() {
  const { brand } = useCurrentStaff()
  return (
    <RoleOnly title={texts.title}>
      <section className="flex flex-col gap-4 pb-6">
        <ScreenHeader
          title={texts.title}
          back={<BackLink to="/settings">{messages.settings.title}</BackLink>}
        />
        <Tabs
          tabs={[
            { id: 'content', label: messages.settings.content, content: <BrandForm /> },
            {
              id: 'history',
              label: messages.history.title,
              content: (
                <RecordHistory
                  table="brands"
                  recordId={brand.id}
                  tables={settingsHistoryTables}
                />
              ),
            },
          ]}
        />
      </section>
    </RoleOnly>
  )
}

function BrandForm() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'brand_settings', recordId: brand.id }}
      rules={settingsRules}
      labels={labels}
      load={() => loadSettings(client, brand.id)}
      save={(settings, draft) => saveSettings(client, brand.id, settings, draft)}
      onSaved={() =>
        Promise.all(
          ['account', 'history'].map((key) =>
            queryClient.invalidateQueries({ queryKey: [key] }),
          ),
        )
      }
    >
      {({ register, formState: { errors } }) => (
        <>
          <FormField
            label={labels.name}
            error={errors.name?.message}
            {...register('name')}
          />
          <ColorField
            label={labels.primary_color}
            hint={texts.colorHint}
            {...register('primary_color')}
          />
          <TextAreaField label={labels.address} {...register('address')} />
          <FormField
            label={labels.whatsapp_number}
            type="tel"
            error={errors.whatsapp_number?.message}
            {...register('whatsapp_number')}
          />
          <TextAreaField
            label={labels.document_footer}
            hint={texts.footerHint}
            {...register('document_footer')}
          />
          <SelectField
            label={labels.session_timeout_minutes}
            choices={idleChoices}
            {...register('session_timeout_minutes')}
          />
          <FormField
            label={labels.sewing_day_limit}
            hint={texts.sewingDaysHint}
            inputMode="numeric"
            autoComplete="off"
            maxLength={3}
            error={errors.sewing_day_limit?.message}
            {...register('sewing_day_limit')}
          />
          <fieldset className="flex min-w-0 flex-col gap-4 border-t pt-5">
            <legend className="float-left title text-2xl">{texts.prefixes}</legend>
            <p className="text-muted-foreground">{texts.prefixHint}</p>
            {prefixes.map((field) => (
              <FormField
                key={field}
                label={labels[field]}
                autoCapitalize="characters"
                autoComplete="off"
                maxLength={5}
                className="uppercase"
                error={errors[field]?.message}
                {...register(field)}
              />
            ))}
          </fieldset>
        </>
      )}
    </DraftForm>
  )
}
