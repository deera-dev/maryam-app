import type { ReactNode } from 'react'
import { cn } from './cn'

const overlaps = {
  none: 'pb-7 before:bottom-0',
  field: 'pb-2 before:-bottom-11',
  tiles: 'before:-bottom-30',
}

type ScreenHeaderProps = {
  title: string
  isRecord?: boolean
  back?: ReactNode
  overlap?: keyof typeof overlaps
  children?: ReactNode
}

export function ScreenHeader(props: ScreenHeaderProps) {
  const { title, isRecord = false, back, overlap = 'none', children } = props
  return (
    <header
      className={cn(
        'relative flex flex-col items-start gap-2 text-on-satin before:satin before:-top-16 before:-z-10 before:absolute before:left-(--satin-start,-1.25rem) before:w-screen before:bg-satin lg:before:left-(--satin-start,-3rem)',
        back ? 'pt-0' : 'pt-3',
        overlaps[overlap],
      )}
    >
      {back}
      <h1
        className={cn(
          'max-w-full text-balance break-words',
          isRecord
            ? 'font-extrabold text-2xl'
            : 'font-display font-normal text-4xl leading-tight lg:text-5xl',
        )}
      >
        {title}
      </h1>
      {children}
    </header>
  )
}
