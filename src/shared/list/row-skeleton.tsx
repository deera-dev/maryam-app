import { cn } from '@/shared/cn'
import { messages } from '@/shared/messages'
import { cardListClasses, tileListClasses } from '@/shared/records/record-row'

const placeholders = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth']

export function RowSkeleton({ isGrid = false }: { isGrid?: boolean }) {
  return (
    <div
      role="status"
      aria-label={messages.app.loading}
      className={cn(
        isGrid ? tileListClasses : cardListClasses,
        'slide-in-from-bottom-0 fill-mode-both delay-300',
      )}
    >
      {placeholders.map((name) => (
        <div
          key={name}
          className={cn(
            'panel flex min-h-21 flex-col justify-center gap-2 px-5',
            isGrid && 'min-h-64',
          )}
        >
          <div className="h-5 w-40 max-w-full rounded-full bg-wash" />
          <div className="h-4 w-56 max-w-full rounded-full bg-wash" />
        </div>
      ))}
    </div>
  )
}
