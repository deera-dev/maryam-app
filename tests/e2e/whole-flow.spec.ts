import { type BrowserContextOptions, test } from '@playwright/test'
import { close } from './whole-flow/close'
import { make } from './whole-flow/make'
import { hire, letCashierIn } from './whole-flow/people'
import { sell } from './whole-flow/sell'
import { hireWorkers, setUp } from './whole-flow/set-up'

test('nine people take cloth all the way to the reports', async ({
  browser,
}, testInfo) => {
  test.skip(testInfo.project.name === 'phone-390', 'the other two widths are enough')
  test.setTimeout(300_000)
  const crew = await hire(browser, testInfo.project.use as BrowserContextOptions)
  await test.step('the owner sets up an empty shop', async () => {
    await setUp(crew.owner)
    await letCashierIn(crew.owner)
    await hireWorkers(crew.sewing)
  })
  await test.step('cloth becomes goods', () => make(crew))
  await test.step('goods are sold', () => sell(crew))
  await test.step('wages and debts are paid, and the reports add up', () => close(crew))
})
