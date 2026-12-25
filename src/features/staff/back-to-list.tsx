import { Link } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'

export function BackToList() {
  return (
    <Button asChild variant="link" size="inline" className="self-start">
      <Link to="/staff">
        <ChevronLeft aria-hidden className="size-5" />
        {messages.staff.title}
      </Link>
    </Button>
  )
}
