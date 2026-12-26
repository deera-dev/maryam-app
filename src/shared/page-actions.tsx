import { Link, type LinkProps } from '@tanstack/react-router'
import { Ellipsis, Plus } from 'lucide-react'
import { createContext, type ReactNode, useContext } from 'react'
import { messages } from './messages'
import { Button } from './ui/button'
import { Sheet } from './ui/sheet'

export type PageAction = { to: LinkProps['to']; label: string }

const ActionsBesideContext = createContext<PageAction[]>([])

export const ActionsBesideProvider = ActionsBesideContext.Provider

type ActionLinkProps = PageAction & {
  variant?: 'default' | 'beside'
  className?: string
  replace?: boolean
}

function ActionLink({ to, label, variant = 'default', ...props }: ActionLinkProps) {
  return (
    <Button asChild variant={variant} size={variant === 'beside' ? 'sm' : 'default'}>
      <Link to={to} {...props}>
        <Plus aria-hidden className="size-5" />
        {label}
      </Link>
    </Button>
  )
}

function MoreActions({ actions }: { actions: PageAction[] }) {
  return (
    <Sheet
      name="page-actions"
      title={messages.pageActions.more}
      trigger={
        <Button
          variant="beside"
          size="sm"
          aria-label={messages.pageActions.more}
          className="w-12 px-0 lg:hidden"
        >
          <Ellipsis aria-hidden className="size-6" />
        </Button>
      }
    >
      {() =>
        actions.map((action) => <ActionLink key={action.label} {...action} replace />)
      }
    </Sheet>
  )
}

type PageActionsProps = {
  own?: ReactNode | undefined
  rare?: PageAction | null | undefined
}

export function PageActions({ own, rare }: PageActionsProps) {
  const fromSection = useContext(ActionsBesideContext)
  const all = rare ? [...fromSection, rare] : fromSection
  const main = own ? undefined : all[0]
  const [next, ...rest] = own ? all : all.slice(1)
  if (!own && !main) return null

  return (
    <nav
      aria-label={messages.pageActions.label}
      className="fixed right-(--gutter) bottom-[calc(6.75rem+env(safe-area-inset-bottom))] z-20 flex flex-col-reverse items-end gap-2 lg:static lg:flex-row lg:flex-wrap lg:items-center lg:justify-end lg:gap-3 print:hidden"
    >
      {own ?? (main ? <ActionLink {...main} /> : null)}
      {next ? (
        <div className="flex items-center gap-2 lg:gap-3">
          {rest.length > 0 ? <MoreActions actions={rest} /> : null}
          <ActionLink {...next} variant="beside" />
          {rest.map((action) => (
            <ActionLink
              key={action.label}
              {...action}
              variant="beside"
              className="max-lg:hidden"
            />
          ))}
        </div>
      ) : null}
    </nav>
  )
}
