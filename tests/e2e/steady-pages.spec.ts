import { expect, type Page, test } from '@playwright/test'
import { expectHeading, password, signOut } from './accounts-helpers'
import { addBrand, addMaterials, signInAsAdmin } from './brand-helpers'

type Frame = { title: string; scroll: number }

const frames = 'steadyPageFrames'

async function delayData(page: Page, wait: () => Promise<unknown>) {
  await page.route('**/rest/v1/**', async (route) => {
    await wait()
    await route.fallback()
  })
}

const pause = (time: number) => () => new Promise((resolve) => setTimeout(resolve, time))

async function recordFrames(page: Page) {
  await page.evaluate((key) => {
    const seen: Frame[] = []
    Object.assign(window, { [key]: seen })
    const look = () => {
      const titles = [...document.querySelectorAll('main h1')].filter((title) =>
        title.checkVisibility({ opacityProperty: true }),
      )
      const title = titles.map((each) => each.textContent?.trim()).join('')
      seen.push({ title, scroll: window.scrollY })
      requestAnimationFrame(look)
    }
    look()
  }, frames)
}

function readFrames(page: Page): Promise<Frame[]> {
  return page.evaluate((key) => Reflect.get(window, key), frames)
}

async function expectShown(page: Page, title: string) {
  await expect.poll(async () => (await readFrames(page)).at(-1)?.title).toBe(title)
}

test('the old page stays in view until the new one can be drawn', async ({ page }) => {
  const subdomain = addBrand()
  addMaterials(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/suppliers')
  await expect(page.getByText('Toko Kain')).toBeVisible()

  await delayData(page, pause(150))
  await recordFrames(page)
  await page.getByText('Toko Kain').click()
  await expectShown(page, 'Toko Kain')
  const titles = (await readFrames(page)).map(({ title }) => title)
  expect([...new Set(titles)]).toEqual(['Supplier', 'Toko Kain'])
})

test('a page that takes long shows its placeholder', async ({ page }) => {
  const subdomain = addBrand()
  addMaterials(subdomain)
  await signInAsAdmin(page, subdomain)
  await page.goto('/suppliers')
  await expect(page.getByText('Toko Kain')).toBeVisible()

  let arrive = () => {}
  const arrival = new Promise<void>((resolve) => {
    arrive = resolve
  })
  await delayData(page, () => arrival)
  await page.getByText('Toko Kain').click()
  await expect(page.getByRole('status', { name: 'Sedang dibuka' })).toBeVisible()
  await expect(page.getByText('Toko Kain')).toBeHidden()
  arrive()
  await expectHeading(page, 'Toko Kain')
})

test('the old page keeps its place while the new one loads', async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, 'the menu only scrolls on a phone')
  await signInAsAdmin(page, addBrand())
  await page.goto('/staff')
  await expectHeading(page, 'Staf')
  await page.goto('/menu')
  const staff = page.getByRole('main').getByRole('link', { name: 'Akun staf' })
  await expect(staff).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => window.scrollTo(0, 120))
  await delayData(page, pause(150))
  await recordFrames(page)
  await staff.evaluate((link: HTMLElement) => link.click())
  await expectShown(page, 'Staf')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  const seen = await readFrames(page)
  const oldPlaces = seen
    .filter(({ title }) => title === 'Menu')
    .map(({ scroll }) => scroll)
  expect([...new Set(oldPlaces)]).toEqual([120])
})

test('the sign-in page stays in view until the home page is there', async ({ page }) => {
  const username = await signInAsAdmin(page, addBrand())
  await signOut(page)
  await delayData(page, pause(100))
  await recordFrames(page)
  await page.getByLabel('Nama pengguna').fill(username)
  await page.getByLabel('Kata sandi', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect.poll(async () => (await readFrames(page)).at(-1)?.title).toMatch(/^Halo/)
  const titles = (await readFrames(page)).map(({ title }) => title)
  expect([...new Set(titles)]).toEqual(['Masuk', expect.stringMatching(/^Halo/)])
})

test('the app opens in the chosen look before its files arrive', async ({ page }) => {
  await page.goto('/sign-in')
  await page.evaluate(() => localStorage.setItem('maryam-theme', 'dark'))
  await page.route('**/assets/index-*.js', async (route) => {
    await pause(700)()
    await route.fallback()
  })
  await page.goto('/sign-in', { waitUntil: 'commit' })
  const start = page.locator('#start')
  await expect(start).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expectHeading(page, 'Masuk')
  await expect(start).toBeHidden()
})

test('pages of the menu are loaded ahead', async ({ page, isMobile }) => {
  const files: string[] = []
  page.on('response', (response) => files.push(response.url()))
  await signInAsAdmin(page, addBrand())
  await expect
    .poll(() => files.some((file) => file.includes('/suppliers-page-')), {
      timeout: 15_000,
    })
    .toBe(true)
  await page.route('**/assets/**', (route) => route.abort())
  if (isMobile) await page.getByRole('link', { name: 'Menu', exact: true }).click()
  await page.getByRole('link', { name: /^Supplier/ }).click()
  await expectHeading(page, 'Supplier')
})
