import type { Locator, Page } from '@playwright/test'
import type { TopicId } from '@/app/guide/sections'

export type Person =
  'dewi' | 'sari' | 'budi' | 'wawan' | 'ratna' | 'lina' | 'rina' | 'agus' | 'maya'

type Target = string | RegExp | ((page: Page) => Locator)

type Act = (page: Page) => Promise<unknown>

export type Shot = {
  who?: Person
  path: string
  about?: [kind: string, name: string]
  before?: Act[]
  firstTime?: true
  from?: Target
  marks: Record<number, Target>
}

export type Shots = Partial<Record<TopicId, Shot>>

function placesOf(page: Page, target: Exclude<Target, (page: Page) => Locator>) {
  const isExact = typeof target === 'string'
  const named = { name: target, exact: isExact }
  const text = page.getByText(target, { exact: isExact })
  return [
    page.getByRole('button', named),
    page.getByRole('link', named),
    page.getByRole('tab', named),
    page.locator('label').filter({ has: text }),
    page.getByLabel(target, { exact: isExact }),
    text,
  ]
}

const longestSearch = 5000
const pause = 200

export async function find(page: Page, target: Target): Promise<Locator> {
  if (typeof target === 'function') return target(page)
  const places = placesOf(page, target).map((place) => place.filter({ visible: true }))
  for (let waited = 0; waited < longestSearch; waited += pause) {
    for (const place of places) if ((await place.count()) > 0) return place.first()
    await page.waitForTimeout(pause)
  }
  throw new Error(`Nothing on the screen is called ${target}`)
}

export const tap =
  (target: Target): Act =>
  async (page) =>
    (await find(page, target)).click()

export const type =
  (label: string | RegExp, value: string): Act =>
  async (page) => {
    const field = page.getByLabel(label, { exact: true }).first()
    await field.fill(value)
    await field.blur()
  }

export const choose =
  (label: string, option: string): Act =>
  (page) =>
    page.getByLabel(label, { exact: true }).selectOption({ label: option })

export const pick =
  (label: string, row: string | RegExp): Act =>
  async (page) => {
    await (await find(page, label)).click()
    await page.getByRole('dialog').getByText(row).first().click()
  }

export const pickMany =
  (label: string, row: RegExp): Act =>
  async (page) => {
    await pick(label, row)(page)
    await page.getByRole('dialog').getByRole('button').last().click()
  }

export const enter =
  (column: string, text: string): Act =>
  async (page) => {
    await page.getByLabel(`${column}, baris 1`, { exact: true }).fill(text)
    await page.getByRole('listbox', { name: column }).getByRole('option').first().click()
  }
