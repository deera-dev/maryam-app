import { Link } from '@tanstack/react-router'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

const pages = [
  { to: '/stock/counts', label: messages.stockCount.title },
  { to: '/stock/openings', label: messages.openingStock.title },
  { to: '/stock/movements', label: messages.stockMovement.title },
] as const

export function StockLinks() {
  return (
    <nav aria-label={messages.stock.short} className="flex flex-wrap gap-2">
      {pages.map(({ to, label }) => (
        <Button key={to} asChild variant="outline" size="sm">
          <Link to={to}>{label}</Link>
        </Button>
      ))}
    </nav>
  )
}
