import type { ReactNode } from 'react'

type ScreenMessageProps = {
  title: string
  body?: string | undefined
  children?: ReactNode
}

export function ScreenMessage({ title, body, children }: ScreenMessageProps) {
  return (
    <section className="flex flex-col items-start gap-4 py-10">
      <h1 className="font-extrabold text-2xl">{title}</h1>
      {body ? <p className="text-muted-foreground">{body}</p> : null}
      {children}
    </section>
  )
}
