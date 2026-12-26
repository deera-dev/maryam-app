import { screen, within } from '@testing-library/react'
import type { StaffRole } from '@/shared/current-staff'
import { fakeSupabase, sampleBrand } from './fake-supabase'

export async function namesIn(role: 'navigation' | 'list', name: string) {
  const area = await screen.findByRole(role, { name })
  return within(area)
    .getAllByRole('link')
    .map((link) => {
      const spoken = link.cloneNode(true) as HTMLElement
      for (const hidden of spoken.querySelectorAll('[aria-hidden]')) hidden.remove()
      return spoken.textContent
    })
}

export function signInAs(roles: StaffRole[], isOwner = false) {
  fakeSupabase({
    brands: [sampleBrand({ is_owner: isOwner, roles })],
  }).keepSignedIn()
}

export async function homeTasks() {
  const [main] = await namesIn('navigation', 'Tugas utama')
  const others = screen.queryByRole('navigation', { name: 'Tugas' })
  return [main, ...(others ? await namesIn('navigation', 'Tugas') : [])]
}
