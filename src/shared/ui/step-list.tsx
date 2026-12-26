import type { ReactNode } from 'react'

type StepListProps = { steps: readonly string[]; firstIcon?: ReactNode }

export function StepList({ steps, firstIcon }: StepListProps) {
  return (
    <ol className="flex flex-col gap-4 pb-2">
      {steps.map((step, index) => (
        <li key={step} className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex size-12 shrink-0 items-center justify-center rounded-full bg-wash font-bold text-lg text-primary"
          >
            {(index === 0 && firstIcon) || index + 1}
          </span>
          <span className="min-w-0">{step}</span>
        </li>
      ))}
    </ol>
  )
}
