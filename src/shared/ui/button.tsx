import { cva, type VariantProps } from 'class-variance-authority'
import { LoaderCircle } from 'lucide-react'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'
import { cn } from '@/shared/cn'

const buttonVariants = cva(
  'inline-flex max-w-full shrink-0 items-center justify-center gap-2 press rounded-full font-bold outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'satin action shadow-raised hover:brightness-95',
        outline: 'bg-wash hover:bg-border',
        beside: 'border-2 border-accent bg-card text-primary shadow-raised hover:bg-wash',
        destructive: 'bg-destructive text-background hover:bg-destructive/90',
        link: 'text-primary underline underline-offset-4',
        onSatin: 'bg-main text-on-main shadow-raised hover:brightness-95',
        back: '-ml-1 text-on-satin focus-visible:ring-on-satin/70',
      },
      size: {
        default: 'h-15 px-7 text-lg',
        sm: 'h-12 px-5',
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
