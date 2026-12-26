import type { ReactNode } from 'react'

type FoldedLabelProps = { name: string; children?: ReactNode }

export function FoldedLabel({ name, children }: FoldedLabelProps) {
  return (
    <div className="absolute top-0 left-full z-30 hidden pl-3 group-has-[:focus-visible]:block group-hover:block">
      <div className="panel w-max max-w-64 px-4 py-2.5 shadow-raised">
        <p aria-hidden className="font-bold">
          {name}
        </p>
        {children}
      </div>
    </div>
  )
}
