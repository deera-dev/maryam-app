import { useEffect, useRef } from 'react'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'

type MoreRowsProps = {
  hasNextPage: boolean
  isFetchingNextPage: boolean
  isFetchNextPageError: boolean
  error: unknown
  fetchNextPage: () => unknown
}

export function MoreRows({
  hasNextPage,
  isFetchingNextPage,
  isFetchNextPageError,
  error,
  fetchNextPage,
}: MoreRowsProps) {
  const end = useRef<HTMLDivElement>(null)
  const loadsByItself = hasNextPage && !isFetchingNextPage && !isFetchNextPageError

  useEffect(() => {
    if (!end.current || !loadsByItself) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) fetchNextPage()
      },
      { rootMargin: '600px' },
    )
    observer.observe(end.current)
    return () => observer.disconnect()
  }, [loadsByItself, fetchNextPage])

  if (!hasNextPage) return null
  return (
    <div ref={end} className="flex flex-col items-start gap-3 py-4">
      {isFetchNextPageError ? <FormError error={error} /> : null}
      <Button
        variant="outline"
        size="sm"
        pending={isFetchingNextPage}
        onClick={() => fetchNextPage()}
      >
        {isFetchNextPageError ? messages.error.retry : messages.list.more}
      </Button>
    </div>
  )
}
