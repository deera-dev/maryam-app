import { useLocation } from '@tanstack/react-router'
import { useOverlay } from '@/shared/use-overlay'

const cartOverlay = 'cart'
const insideCart = /^(cart|change:)/

export function useCart() {
  const [, setOpen] = useOverlay(cartOverlay)
  const isOpen = useLocation({
    select: ({ state }) => insideCart.test(state.overlay ?? ''),
  })
  return { isOpen, open: () => setOpen(true), close: () => setOpen(false) }
}
