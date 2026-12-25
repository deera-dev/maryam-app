import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { messages } from '@/shared/messages'
import { useOverlay } from '@/shared/use-overlay'

type SheetProps = {
  name: string
  title: string
  trigger: ReactNode
  children: (close: () => void) => ReactNode
}

export function Sheet({ name, title, trigger, children }: SheetProps) {
  const [open, setOpen] = useOverlay(name)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fade-in fixed inset-0 z-40 animate-in bg-shade/60" />
        <Dialog.Content
          aria-describedby={undefined}
          className="slide-in-from-bottom-16 sm:-translate-1/2 fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] animate-in ease-spring flex-col duration-500 gap-4 overflow-y-auto rounded-t-[2.25rem] bg-background px-(--gutter) pt-6 pb-[calc(2rem+env(safe-area-inset-bottom))] outline-none motion-reduce:animate-none sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-full sm:max-w-md sm:rounded-card sm:px-5"
        >
          <div className="flex items-center justify-between gap-4">
            <Dialog.Title className="title text-2xl">{title}</Dialog.Title>
            <Dialog.Close
              aria-label={messages.app.close}
              className="press flex size-12 shrink-0 items-center justify-center rounded-full bg-wash outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50"
            >
              <X aria-hidden className="size-6" />
            </Dialog.Close>
          </div>
          {children(() => setOpen(false))}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
