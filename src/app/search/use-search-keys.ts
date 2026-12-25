import { useNavigate } from '@tanstack/react-router'
import { type KeyboardEvent, useEffect } from 'react'

export const searchFieldId = 'search-everything'

function searchField() {
  return document.getElementById(searchFieldId) as HTMLInputElement | null
}

export function focusSearch() {
  searchField()?.focus({ preventScroll: true })
}

export function useSearchShortcut() {
  const navigate = useNavigate()
  useEffect(() => {
    function open(event: globalThis.KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      const field = searchField()
      if (field) field.select()
      else navigate({ to: '/search' })
    }
    window.addEventListener('keydown', open)
    return () => window.removeEventListener('keydown', open)
  }, [navigate])
}

export function moveThroughResults(event: KeyboardEvent<HTMLElement>) {
  const isField = (event.target as HTMLElement).id === searchFieldId
  const step = event.key === 'ArrowUp' ? -1 : 1
  const moves = event.key === 'ArrowDown' || event.key === 'ArrowUp'
  if (!moves && !(isField && event.key === 'Enter')) return

  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>('input, li a, li button'),
  ]
  const here = stops.indexOf(event.target as HTMLElement)
  const next = stops[here + step]
  if (here === -1 || !next) return
  event.preventDefault()
  next.focus()
}
