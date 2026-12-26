import { createContext, type ReactNode, useContext } from 'react'
import { cn } from './cn'
import { type PageAction, PageActions } from './page-actions'

const HeaderNoteContext = createContext<ReactNode>(null)

export const HeaderNoteProvider = HeaderNoteContext.Provider

type ScreenHeaderProps = {
  title: string
  isRecord?: boolean
  back?: ReactNode
  holdsSearch?: boolean
  action?: ReactNode
  rareAction?: PageAction | null | undefined
  children?: ReactNode
}

export function ScreenHeader(props: ScreenHeaderProps) {
  const { title, isRecord = false, back, holdsSearch = false, children } = props
  const { action, rareAction } = props
  const note = useContext(HeaderNoteContext)
  return (
    <header
      className={cn(
        'relative flex flex-col items-start gap-2 text-on-satin before:satin before:-top-16 before:-z-10 before:absolute before:left-(--satin-start,calc(var(--gutter)*-1)) before:w-screen before:rounded-b-[2.5rem] before:bg-satin',
        back ? 'pt-0' : 'pt-3',
        holdsSearch ? 'before:-bottom-25' : 'pb-8 before:bottom-0',
      )}
    >
      {back}
      <div className="flex w-full items-center justify-between gap-6">
        <h1
          className={cn(
            'title min-w-0 max-w-full text-balance break-words lg:text-5xl',
            isRecord ? 'text-3xl' : 'text-[2.5rem]',
          )}
        >
          {title}
        </h1>
        <PageActions own={action} rare={rareAction} />
      </div>
      {back ? null : note}
      {children}
    </header>
  )
}
