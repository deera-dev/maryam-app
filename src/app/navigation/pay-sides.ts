import type { PageId } from './app-pages'

const paySides = ['pieceRate', 'staff'] as const
type PaySide = (typeof paySides)[number]

const twins: Record<PaySide, PageId>[] = [
  { pieceRate: 'cashAdvances', staff: 'staffAdvances' },
  { pieceRate: 'payAdjustments', staff: 'salaryAdjustments' },
]

const staffPages: PageId[] = ['salaries', 'staffAdvances', 'salaryAdjustments']

export function hideOtherSide(pages: PageId[], here: PageId | undefined) {
  const isStaffSide = here !== undefined && staffPages.includes(here)
  const [mine, other]: [PaySide, PaySide] = isStaffSide
    ? ['staff', 'pieceRate']
    : ['pieceRate', 'staff']
  const hidden = twins
    .filter((twin) => pages.includes(twin[mine]))
    .map((twin) => twin[other])
  return pages.filter((page) => !hidden.includes(page))
}

export function bothSides(pages: PageId[], here: PageId | undefined) {
  const twin = twins.find((pair) => paySides.some((side) => pair[side] === here))
  if (!twin || !paySides.every((side) => pages.includes(twin[side]))) return []
  return paySides.map((side) => ({ side, page: twin[side] }))
}
