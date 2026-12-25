import type { ReactNode } from 'react'
import { ScreenHeader } from './screen-header'

type ScreenMessageProps = {
  title: string
  body?: string | undefined
  back?: ReactNode
  children?: ReactNode
}

export function ScreenMessage({ title, body, back, children }: ScreenMessageProps) {
  return (
    <section className="pb-10">
      <ScreenHeader title={title} back={back}>
        {body ? <p className="max-w-xl">{body}</p> : null}
      </ScreenHeader>
      {children ? (
        <div className="flex flex-col items-start gap-5 pt-6">{children}</div>
      ) : null}
    </section>
  )
}
