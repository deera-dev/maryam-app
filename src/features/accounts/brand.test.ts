import { expect, it } from 'vitest'
import { sampleBrand } from '../../../tests/fake-supabase'
import { brandToJoin, brandToOpen } from './brand'

it.each([
  ['maryam.bynamed.com', 'maryam'],
  ['ameena.bynamed.com', 'ameena'],
  ['maryam-dev.bynamed.com', 'maryam'],
  ['127.0.0.1', 'contoh-satu'],
])('%s signs people up for brand %s', (hostname, brand) => {
  expect(brandToJoin(hostname)).toBe(brand)
})

it('opens the brand of the address, never another brand of the same person', () => {
  const brands = [
    sampleBrand({ subdomain: 'ameena' }),
    sampleBrand({ id: 'second', subdomain: 'maryam' }),
  ]
  expect(brandToOpen(brands, 'maryam-dev.bynamed.com')?.id).toBe('second')
  expect(brandToOpen(brands.slice(0, 1), 'maryam-dev.bynamed.com')).toBeNull()
})

it('opens the first brand on a computer that runs the app by itself', () => {
  expect(brandToOpen([sampleBrand()], '127.0.0.1')?.subdomain).toBe('contoh-satu')
  expect(brandToOpen([], '127.0.0.1')).toBeNull()
})
