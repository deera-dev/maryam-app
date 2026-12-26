import { expect, type Page, type TestInfo } from '@playwright/test'
import { expectToFit } from './accounts-helpers'

export async function expectTableToFit(page: Page, testInfo: TestInfo, name: string) {
  await expectToFit(page, testInfo, name)
  const spilling = await page
    .locator('table')
    .locator('th, td')
    .evaluateAll((cells) =>
      cells
        .filter((cell) => cell.checkVisibility() && cell.clientWidth > 1)
        .filter((cell) => cell.scrollWidth > cell.clientWidth + 1)
        .map((cell) => cell.textContent),
    )
  expect(spilling).toEqual([])
}
