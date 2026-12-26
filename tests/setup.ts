import '@testing-library/jest-dom/vitest'
import { cleanup, configure, waitFor } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, expect, vi } from 'vitest'

configure({ asyncUtilTimeout: 4000 })

vi.stubGlobal('scrollTo', vi.fn())
vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query }))

vi.stubGlobal(
  'IntersectionObserver',
  class {
    observe() {}
    disconnect() {}
  },
)

const leavingToast = '[data-sonner-toast][data-removed="true"]'

afterEach(async () => {
  await waitFor(() => expect(document.querySelector(leavingToast)).toBeNull())
  toast.dismiss()
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.text
})
