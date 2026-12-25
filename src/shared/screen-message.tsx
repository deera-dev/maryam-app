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
          <MaryamMark className="pointer-events-none absolute -top-10 -right-6 -z-10 h-44 opacity-25" />
        ) : null}
        {body ? <p className="max-w-xl">{body}</p> : null}
      </ScreenHeader>
      {children ? (
        <div className="flex flex-col items-start gap-5 pt-6">{children}</div>
      ) : null}
    </section>
  )
}
