import { Link, type LinkProps } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { managesBrand, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'

type ManagerOnlyProps = { title: string; children: ReactNode }

export function ManagerOnly({ title, children }: ManagerOnlyProps) {
  const { brand } = useCurrentStaff()
  if (managesBrand(brand)) return children
  return <ScreenMessage title={title} body={messages.error.notAllowed} />
}

export function BackLink({ to, children }: { to: LinkProps['to']; children: ReactNode }) {
  return (
    <Button asChild variant="link" size="inline" className="self-start">
      <Link to={to}>
        <ChevronLeft aria-hidden className="size-5" />
        {children}
      </Link>
    </Button>
  )
}
