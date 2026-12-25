import { useNavigate } from '@tanstack/react-router'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'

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
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  const stops = [
    ...event.currentTarget.querySelectorAll<HTMLElement>('input, li a, li button'),
  ]
  const here = stops.indexOf(event.target as HTMLElement)
  const next = stops[here + (event.key === 'ArrowUp' ? -1 : 1)]
  if (here === -1 || !next) return
  event.preventDefault()
  next.focus()
}

export function useFirstResult(search: string, isSettled: boolean) {
  const [isWanted, setIsWanted] = useState(false)
  const area = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isWanted || !isSettled || searchField()?.value.trim() !== search) return
    setIsWanted(false)
    const [first, second] = area.current?.querySelectorAll<HTMLElement>('li a') ?? []
    if (second) first?.focus()
    else first?.click()
  }, [isWanted, isSettled, search])

  return { area, wantFirst: () => setIsWanted(true) }
}
