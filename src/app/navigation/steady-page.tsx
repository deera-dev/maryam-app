import { Outlet, useRouter } from '@tanstack/react-router'
import { useLayoutEffect, useRef } from 'react'
import { cn } from '@/shared/cn'
import { ProgressLine } from '@/shared/ui/route-progress'
import { keepOldPage } from './keep-old-page'

const frameClasses = [
  '*:data-[part=line]:hidden *:data-[part=old]:[&_*]:animate-none!',
  'data-kept:grid data-kept:grid-cols-[minmax(0,1fr)] data-kept:*:col-start-1 data-kept:*:row-start-1',
  'data-kept:*:data-[part=line]:block',
  'data-kept:*:data-[part=new]:pointer-events-none data-kept:*:data-[part=new]:opacity-0',
]

export function SteadyPage() {
  const router = useRouter()
  const frame = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const oldPage = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!frame.current || !page.current || !oldPage.current) return
    return keepOldPage(router, {
      frame: frame.current,
      page: page.current,
      oldPage: oldPage.current,
    })
  }, [router])

  return (
    <div ref={frame} className={cn('group/page', frameClasses)}>
      <div data-part="line">
        <ProgressLine />
      </div>
      <div ref={oldPage} data-part="old" inert aria-hidden />
      <div ref={page} data-part="new">
        <Outlet />
      </div>
    </div>
  )
}
