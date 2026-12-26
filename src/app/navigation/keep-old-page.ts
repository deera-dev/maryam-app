import type { AnyRouter } from '@tanstack/react-router'

const longestWait = { page: 500, part: 250 }

const loadingPage = '[data-loading="page"]'
const loadingPart = '[data-loading]'

type Places = { frame: HTMLElement; page: HTMLElement; oldPage: HTMLElement }

function findReplaced(changes: MutationRecord[], page: HTMLElement) {
  return changes
    .filter(({ target }) => target === page)
    .flatMap(({ removedNodes }) => [...removedNodes])
    .filter((node) => node instanceof Element && !node.isConnected) as Element[]
}

function wasReady(replaced: Element[]) {
  return (
    replaced.length > 0 &&
    !replaced.some((node) => node.matches(loadingPart) || node.querySelector(loadingPart))
  )
}

export function keepOldPage(router: AnyRouter, { frame, page, oldPage }: Places) {
  let timer: number | undefined
  let oldScroll = window.scrollY
  let newScroll: number | null = null

  const isKept = () => 'kept' in frame.dataset

  function showNewPage() {
    window.clearTimeout(timer)
    delete frame.dataset.kept
    oldPage.replaceChildren()
    if (newScroll !== null) window.scrollTo(0, newScroll)
    newScroll = null
  }

  function keep(replaced: Element[]) {
    oldPage.replaceChildren(...replaced)
    frame.dataset.kept = ''
    timer = window.setTimeout(
      () => {
        showNewPage()
        frame.dataset.late = ''
      },
      longestWait[page.querySelector(loadingPage) ? 'page' : 'part'],
    )
  }

  function followPage(changes: MutationRecord[]) {
    const isWaiting = page.querySelector(loadingPart) !== null
    if (!isWaiting) {
      delete frame.dataset.late
      if (isKept()) showNewPage()
      return
    }
    if (isKept()) return
    const replaced = findReplaced(changes, page)
    if (wasReady(replaced)) keep(replaced)
  }

  function rememberScroll() {
    if (!isKept()) oldScroll = window.scrollY
  }

  if (page.querySelector(loadingPart)) frame.dataset.late = ''
  const observer = new MutationObserver(followPage)
  observer.observe(page, { childList: true, subtree: true })
  window.addEventListener('scroll', rememberScroll, { passive: true })
  const stopFollowing = router.subscribe('onRendered', () => {
    if (!isKept()) return
    newScroll = window.scrollY
    window.scrollTo(0, oldScroll)
  })

  return () => {
    window.clearTimeout(timer)
    observer.disconnect()
    window.removeEventListener('scroll', rememberScroll)
    stopFollowing()
  }
}
