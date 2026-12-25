import { cn } from '@/shared/cn'
import { type IconName, type Shape, shapes } from './shapes'

type IconProps = { name: IconName; filled?: boolean; className?: string }

export function Icon({ name, filled = false, className }: IconProps) {
  const { body, marks = [], lines = [] }: Shape = shapes[name]
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('shrink-0', className)}
    >
      {body.map((path) => (
        <path
          key={path}
          d={path}
          {...(filled && { fill: 'currentColor', strokeWidth: 1 })}
        />
      ))}
      {marks.map((path) => (
        <path
          key={path}
          d={path}
          className={filled ? 'stroke-(--icon-mark)' : undefined}
        />
      ))}
      {lines.map((path) => (
        <path key={path} d={path} />
      ))}
    </svg>
  )
}
