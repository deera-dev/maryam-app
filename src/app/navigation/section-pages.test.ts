import { expect, it } from 'vitest'
import type { StaffRole } from '@/shared/current-staff'
import { sampleBrand } from '../../../tests/fake-supabase'
import { appPages, mayOpen, type PageId } from './app-pages'
import { hideOtherSide } from './pay-sides'
import { menuSections, placeAt } from './sections'

const roles: StaffRole[] = [
  'admin',
  'fabric_warehouse',
  'cutting',
  'sewing',
  'finishing',
  'cashier',
  'distribution',
  'finance',
]
const everyPair = roles.flatMap((one) => roles.map((other) => [one, other] as const))
const outsideTheMenu: PageId[] = ['payDebt']

it.each(everyPair)('reaches every page in three presses as %s and %s', (one, other) => {
  const brand = sampleBrand({ roles: [one, other], permissions: ['view_salary'] })
  const reached = new Set<PageId>()
  for (const { to, links } of menuSections(brand)) {
    for (const address of [to, ...links.map((link) => link.to)]) {
      const place = placeAt(brand, address)
      if (!place) throw new Error(`Nothing at ${address}`)
      const { group, page } = place
      for (const next of hideOtherSide([...group.pages, ...group.actions], page)) {
        reached.add(next)
      }
    }
  }
  const missing = (Object.keys(appPages) as PageId[]).filter(
    (page) =>
      mayOpen(brand, page) && !reached.has(page) && !outsideTheMenu.includes(page),
  )
  expect(missing).toEqual([])
})

it('opens what used to have its own menu as directly as before', () => {
  const owner = sampleBrand({ is_owner: true, roles: [] })
  const direct = menuSections(owner).flatMap(({ to, links }) => [
    to,
    ...links.map((link) => link.to),
  ])
  const oldMenus: PageId[] = [
    'products',
    'fabrics',
    'supplies',
    'suppliers',
    'workOrders',
    'handToTailor',
    'finishing',
    'payWages',
    'sales',
    'deliveries',
    'cash',
    'salesReport',
    'staff',
    'settings',
  ]
  expect(direct).toEqual(
    expect.arrayContaining(oldMenus.map((page) => appPages[page].to)),
  )
})

it('opens the most exact page of an address', () => {
  const owner = sampleBrand({ is_owner: true, roles: [] })
  const pageAt = (path: string) => placeAt(owner, path)?.page
  expect(pageAt('/cutting')).toBe('recordCutting')
  expect(pageAt('/cutting/orders/new')).toBe('workOrders')
  expect(pageAt('/settings/history')).toBe('history')
  expect(pageAt('/settings/brand')).toBe('settings')
  expect(pageAt('/account')).toBeUndefined()
})
