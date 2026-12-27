import type { AppClient } from '@/lib/supabase'
import type { DraftKey } from '@/shared/drafts/draft-form'
import { defaultBrandColor } from '@/shared/theme/brand-color'
import { type BrandSettings, prefixFields } from './settings-rules'

const defaultIdleMinutes = 720

export async function loadSettings(
  client: AppClient,
  brandId: string,
): Promise<BrandSettings> {
  const { data, error } = await client
    .from('brands')
    .select(
      'name, brand_settings(primary_color, address, whatsapp_number, document_footer, session_timeout_minutes, sewing_day_limit), document_prefixes(document_type, prefix)',
    )
    .eq('id', brandId)
    .single()
  if (error) throw error
  const settings = data.brand_settings
  const prefixOf = (type: keyof typeof prefixFields) =>
    data.document_prefixes.find(({ document_type }) => document_type === type)?.prefix ??
    ''
  return {
    name: data.name,
    primary_color: settings?.primary_color ?? defaultBrandColor,
    address: settings?.address ?? '',
    whatsapp_number: settings?.whatsapp_number ?? '',
    document_footer: settings?.document_footer ?? '',
    session_timeout_minutes: String(
      settings?.session_timeout_minutes ?? defaultIdleMinutes,
    ),
    sewing_day_limit: String(settings?.sewing_day_limit ?? ''),
    delivery_note_prefix: prefixOf('delivery_note'),
    receipt_prefix: prefixOf('receipt'),
    payment_slip_prefix: prefixOf('payment_slip'),
    purchase_prefix: prefixOf('purchase'),
    stock_count_prefix: prefixOf('stock_count'),
    finishing_batch_prefix: prefixOf('finishing_batch'),
  }
}

export async function saveSettings(
  client: AppClient,
  brandId: string,
  settings: BrandSettings,
  draft: DraftKey,
) {
  const { error } = await client.rpc('save_brand_settings', {
    brand_id: brandId,
    name: settings.name,
    primary_color: settings.primary_color,
    address: settings.address,
    whatsapp_number: settings.whatsapp_number,
    document_footer: settings.document_footer,
    session_timeout_minutes: Number(settings.session_timeout_minutes),
    ...(settings.sewing_day_limit
      ? { sewing_day_limit: Number(settings.sewing_day_limit) }
      : {}),
    prefixes: Object.fromEntries(
      Object.entries(prefixFields).map(([type, field]) => [type, settings[field]]),
    ),
    ...draft,
  })
  if (error) throw error
}
