import { useLocation, useNavigate, useRouter } from '@tanstack/react-router'
import { useCallback, useEffect, useRef } from 'react'

export function useOverlay(name: string) {
  const navigate = useNavigate()
  const router = useRouter()
  const open = useLocation({ select: ({ state }) => state.overlay === name })

  const closing = useRef(false)

  useEffect(() => {
    if (!open) closing.current = false
  }, [open])

  const setOpen = useCallback(
    (next: boolean) => {
      if (next === open) return
      if (!next) {
        if (closing.current) return
        closing.current = true
        router.history.back()
        return
      }
      navigate({
        to: '.',
        search: true,
        state: (current) => ({ ...current, overlay: name }),
        resetScroll: false,
      })
    },
    [name, navigate, open, router],
  )

  return [open, setOpen] as const
}
