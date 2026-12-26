import { screen } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'
import { fakeDrafts } from './fake-drafts'
import { fakeSupabase, openApp, sampleBrand } from './fake-supabase'

export const brand = sampleBrand({ roles: ['admin'] })

export function openSettings(drafts = fakeDrafts()) {
  const saved = {
    name: 'Brand Contoh Satu',
    brand_settings: {
      primary_color: '#be638a',
      address: 'Blok A',
      whatsapp_number: null as string | null,
      document_footer: null,
      session_timeout_minutes: 30,
    },
    document_prefixes: [
      { document_type: 'delivery_note', prefix: 'SJ' },
      { document_type: 'receipt', prefix: 'ST' },
      { document_type: 'payment_slip', prefix: 'NT' },
      { document_type: 'purchase', prefix: 'BL' },
      { document_type: 'stock_count', prefix: 'SO' },
      { document_type: 'finishing_batch', prefix: 'SF' },
    ],
  }
  let refusal: [unknown, number] | null = null
  const server = fakeSupabase({
    brands: [brand],
    answers: {
      ...drafts.answers,
      'GET /rest/v1/brands': () => [saved],
      'POST /rest/v1/rpc/save_brand_settings': () => refusal ?? [null, 204],
    },
  })
  server.keepSignedIn()
  const user = openApp('/settings/brand')
  return {
    ...server,
    drafts,
    saved,
    user,
    refuseWith: (answer: [unknown, number]) => {
      refusal = answer
    },
    savedForms: () => server.sent('/rest/v1/rpc/save_brand_settings'),
  }
}

export const nameField = () => screen.findByLabelText('Nama brand')

export async function rename(user: UserEvent, name: string) {
  await user.clear(await nameField())
  await user.type(await nameField(), name)
}

export const save = (user: UserEvent) =>
  user.click(screen.getByRole('button', { name: 'Simpan' }))
