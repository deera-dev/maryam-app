import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { toast } from 'sonner'
import { afterEach, vi } from 'vitest'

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

afterEach(() => {
  toast.dismiss()
  cleanup()
  localStorage.clear()
  delete document.documentElement.dataset.theme
  delete document.documentElement.dataset.text
})
