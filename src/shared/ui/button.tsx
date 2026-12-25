import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/shared/cn'

const buttonVariants = cva(
  'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-bold outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-raised hover:bg-primary/90',
        outline: 'border border-field-border bg-card hover:bg-wash',
        destructive: 'bg-destructive text-background hover:bg-destructive/90',
        link: 'text-primary underline underline-offset-4',
        onSatin: 'bg-on-satin text-satin shadow-raised hover:bg-on-satin/90',
        back: '-ml-1 text-on-satin focus-visible:ring-on-satin/70',
      },
      size: {
        default: 'h-14 px-6 text-lg',
        sm: 'h-11 px-4',
        inline: 'h-11',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)

type ButtonProps = ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean; pending?: boolean }

export function Button({
  className,
  variant,
  size,
  asChild = false,
  pending = false,
  type = 'button',
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className)
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    )
  }
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || pending}
      aria-busy={pending}
      {...props}
    >
      {pending ? <LoaderCircle aria-hidden className="size-5 animate-spin" /> : null}
      {children}
    </button>
  )
}
