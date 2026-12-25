import { useLocation, useNavigate } from '@tanstack/react-router'
import { useEffect } from 'react'

export function useStayHome() {
  const navigate = useNavigate()
  const staysHome = useLocation({ select: ({ state }) => state.staysHome === true })

  useEffect(() => {
    if (staysHome || !window.matchMedia('(pointer: coarse)').matches) return
    navigate({ to: '/', state: { staysHome: true }, resetScroll: false })
  }, [navigate, staysHome])
}
