import { useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

export function useStayHome() {
  const navigate = useNavigate()
  const needsStep = useLocation({
    select: ({ pathname, state }) => pathname === '/' && !state.staysHome,
  })

  useEffect(() => {
    if (!needsStep || !window.matchMedia('(pointer: coarse)').matches) return
    navigate({ to: '/', state: { staysHome: true }, resetScroll: false })
  }, [navigate, needsStep])
}
