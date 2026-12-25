import { expect, test } from '@playwright/test'
import { newUsername, runSql, signInAsStaff } from './accounts-helpers'

test('an error in the browser ends up on one row in the database', async ({ page }) => {
  await signInAsStaff(page)
  const name = newUsername()
  for (let time = 0; time < 2; time++) {
    await page.evaluate((text) => {
      setTimeout(() => {
        throw new Error(text)
      })
    }, `Broken ${name}`)
  }
  await expect
    .poll(() =>
      runSql(
        `select occurrences, screen, staff_id is not null from private.error_logs where message = 'Broken ${name}'`,
      ),
    )
    .toBe('2|/|t')
})
