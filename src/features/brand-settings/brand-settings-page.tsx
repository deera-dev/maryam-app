import { useQueryClient } from '@tanstack/react-query'
import { useClient } from '@/lib/supabase'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { ColorField } from '@/shared/ui/color-field'
import { FormField } from '@/shared/ui/form-field'
import { SelectField } from '@/shared/ui/select-field'
import { TextAreaField } from '@/shared/ui/text-area-field'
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
  delivery_note_prefix: texts.deliveryNote,
  receipt_prefix: texts.receipt,
  payment_slip_prefix: texts.paymentSlip,
}

const prefixes = [
  'delivery_note_prefix',
  'receipt_prefix',
  'payment_slip_prefix',
] as const

const idleChoices = Object.entries(texts.idleChoices)
  .map(([value, label]) => ({ value, label }))
  .sort((first, second) => Number(first.value) - Number(second.value))

export function BrandSettingsPage() {
  const client = useClient()
  const queryClient = useQueryClient()
  const { brand } = useCurrentStaff()

  if (!managesBrand(brand)) {
    return <ScreenMessage title={texts.title} body={messages.error.notAllowed} />
  }

  return (
    <ScreenMessage title={texts.title}>
      <DraftForm
        target={{ brandId: brand.id, formName: 'brand_settings', recordId: brand.id }}
        rules={settingsRules}
        labels={labels}
        load={() => loadSettings(client, brand.id)}
        save={(settings, draft) => saveSettings(client, brand.id, settings, draft)}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ['account'] })}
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
            <fieldset className="flex min-w-0 flex-col gap-4 border-t pt-5">
              <legend className="float-left font-extrabold text-xl">
                {texts.prefixes}
              </legend>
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
    </ScreenMessage>
  )
}
