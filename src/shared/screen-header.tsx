import type { ReactNode } from 'react'
import { cn } from './cn'

type ScreenHeaderProps = {
  title: string
  isRecord?: boolean
  back?: ReactNode
  holdsSearch?: boolean
  children?: ReactNode
}

export function ScreenHeader(props: ScreenHeaderProps) {
  const { title, isRecord = false, back, holdsSearch = false, children } = props
  return (
    <header
      className={cn(
        'relative flex flex-col items-start gap-2 text-on-satin before:satin before:-top-16 before:-z-10 before:absolute before:left-(--satin-start,-1.25rem) before:w-screen before:rounded-b-[2.5rem] before:bg-satin lg:before:left-(--satin-start,-3rem)',
        back ? 'pt-0' : 'pt-3',
        holdsSearch ? 'before:-bottom-25' : 'pb-8 before:bottom-0',
      )}
    >
      {back}
      <h1
        className={cn(
          'title max-w-full text-balance break-words lg:text-5xl',
          isRecord ? 'text-3xl' : 'text-[2.5rem]',
        )}
      >
        {title}
      </h1>
      {children}
    </header>
  )
}
