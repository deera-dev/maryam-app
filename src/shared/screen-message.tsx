import type { ReactNode } from 'react'
import { MaryamMark } from './brand/maryam-mark'
import { ScreenHeader } from './screen-header'

type ScreenMessageProps = {
  title: string
  body?: string | undefined
  back?: ReactNode
  withMark?: boolean
  children?: ReactNode
}

export function ScreenMessage(props: ScreenMessageProps) {
  const { title, body, back, withMark = false, children } = props
  return (
    <section className="pb-10">
      <ScreenHeader title={title} back={back}>
        {withMark ? (
          <div className="pointer-events-none absolute -top-16 bottom-0 left-(--satin-start,calc(var(--gutter)*-1)) -z-10 w-screen overflow-hidden rounded-b-[2.5rem]">
            <MaryamMark className="absolute top-4 -right-4 h-44 text-satin-icon opacity-20" />
          </div>
        ) : null}
        {body ? <p className="max-w-xl">{body}</p> : null}
      </ScreenHeader>
      {children ? (
        <div className="flex flex-col items-start gap-5 pt-6">{children}</div>
      ) : null}
    </section>
  )
}
