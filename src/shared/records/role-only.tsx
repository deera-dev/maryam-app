import { Link, type LinkProps } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { isOpenTo, type PageRoles, useCurrentStaff } from '@/shared/current-staff'
import { messages } from '@/shared/messages'
import { ScreenMessage } from '@/shared/screen-message'
import { Button } from '@/shared/ui/button'

type RoleOnlyProps = { title: string; roles?: PageRoles; children: ReactNode }

export function RoleOnly({ title, roles = [], children }: RoleOnlyProps) {
  const { brand } = useCurrentStaff()
  if (isOpenTo(brand, roles)) return children
  return <ScreenMessage title={title} body={messages.error.notAllowed} />
}

export type PageLink = Pick<LinkProps, 'to' | 'params' | 'search'>

export function BackLink({ children, ...page }: PageLink & { children: ReactNode }) {
  return (
    <Button asChild variant="back" size="inline">
      <Link {...page}>
        <ChevronLeft aria-hidden className="size-6" />
        {children}
      </Link>
    </Button>
  )
}
