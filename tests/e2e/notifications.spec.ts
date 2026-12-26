import { randomUUID } from 'node:crypto'
import { expect, type Page, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectHeading, expectToFit } from './accounts-helpers'
import { addBrand, addMaterials, signInAsAdmin } from './brand-helpers'

function addNotices(subdomain: string, username: string) {
  const summaryId = randomUUID()
  runSql(`
    with brand as (
      select id, company_id from public.brands where subdomain = '${subdomain}'
    ), reader as (
      select id from public.staff where username = '${username}'
    ), finance as (
      insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
      select brand.company_id, reader.id, brand.id, 'finance' from brand, reader
    ), worker as (
      insert into public.workers (brand_id, code, name)
      select id, 'PC', 'Penjahit Contoh Nama Panjang' from brand returning id
    ), bonus as (
      insert into public.pay_adjustments (brand_id, worker_id, direction, amount, reason, occurred_on)
      select brand.id, worker.id, 'addition', 50000, 'Lembur contoh', current_date from brand, worker
      returning id
    )
    insert into private.notifications
      (id, brand_id, staff_id, kind, source_id, note, summary_day, summary_counts)
    select '${summaryId}', brand.id, reader.id, 'daily_summary'::public.notification_kind, null::uuid, null,
      (now() at time zone 'Asia/Jakarta')::date, '{"sales": 4, "pieces_cut": 1200}'::jsonb
    from brand, reader
    union all
    select gen_random_uuid(), brand.id, reader.id, 'pay_adjustment_recorded', bonus.id, 'Lembur contoh', null, null
    from brand, reader, bonus
  `)
  return summaryId
}

type Shown = { title: string; body: string; data: { path: string } }
type WorkerScope = {
  shown: Shown[]
  registration: { showNotification: (title: string, options: object) => Promise<void> }
  dispatchEvent: (event: Event) => void
}

async function startWorker(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.register('/notification-worker.js')
    await navigator.serviceWorker.ready
  })
  const [running] = page.context().serviceWorkers()
  const worker = running ?? (await page.context().waitForEvent('serviceworker'))
  await worker.evaluate(() => {
    const scope = globalThis as unknown as WorkerScope
    scope.shown = []
    scope.registration.showNotification = async (title, options) => {
      scope.shown.push({ title, ...options } as Shown)
    }
  })
  return worker
}

test('the bell leads to a notice and its daily summary', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  addMaterials(subdomain)
  const username = await signInAsAdmin(page, subdomain)
  await page.goto('/notifications')
  await expect(page.getByText('Belum ada notifikasi.')).toBeVisible()
  await expectToFit(page, testInfo, 'notifications-empty')

  addNotices(subdomain, username)
  await page.goto('/')
  const bell = page.getByRole('link', { name: 'Notifikasi, 2 belum dibaca' })
  await expect(bell).toBeVisible()
  await expectToFit(page, testInfo, 'bell-on-home')
  await bell.click()
  const list = page.getByRole('list', { name: 'Notifikasi' })
  await expect(list).toContainText('4 nota toko, 1.200 pcs dipotong')
  await expect(list).toContainText('Tambahan upah Penjahit Contoh Nama Panjang')
  await expectToFit(page, testInfo, 'notifications')

  await list.getByRole('link', { name: /Ringkasan/ }).click()
  await expectHeading(page, 'Ringkasan harian')
  await expect(page.getByRole('list', { name: 'Upah dan gaji' })).toContainText(
    'Rp 50.000',
  )
  await expectToFit(page, testInfo, 'daily-summary')
  await page.goBack()
  await expect(page.getByRole('link', { name: 'Notifikasi, 1 belum' })).toBeVisible()
  await page.getByRole('button', { name: 'Tandai sudah dibaca' }).click()
  await expect(page.getByRole('link', { name: /belum dibaca/ })).toHaveCount(0)
})

test('an admin sets the time and content of the summary', async ({ page }, testInfo) => {
  const subdomain = addBrand()
  await signInAsAdmin(page, subdomain)
  await page.goto('/settings')
  await page
    .getByRole('link', { name: /Ringkasan harian/ })
    .first()
    .click()
  await expect(page.getByLabel('Jam kirim')).toHaveValue('20:00')
  await page.getByLabel('Jam kirim').selectOption('18:30')
  await page.getByText('Kas', { exact: true }).click()
  await expectToFit(page, testInfo, 'summary-settings')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await expect
    .poll(() =>
      runSql(`
        select daily_notification_time || ' ' || daily_summary_parts::text from public.brand_settings
        where brand_id = (select id from public.brands where subdomain = '${subdomain}')
      `),
    )
    .toContain('18:30:00 {sales,orders,production,adjustments}')
})

test('a message on the phone opens its page in the open app', async ({ page }) => {
  const subdomain = addBrand()
  const username = await signInAsAdmin(page, subdomain)
  addMaterials(subdomain)
  const id = addNotices(subdomain, username)
  const worker = await startWorker(page)

  const message = {
    title: 'Ringkasan Sabtu, 26 Des',
    body: '4 nota toko.',
    tag: id,
    path: `/notifications/${id}`,
  }
  const browser = await page.context().newCDPSession(page)
  const registered = new Promise<string>((resolve) => {
    browser.on('ServiceWorker.workerRegistrationUpdated', ({ registrations }) => {
      const [registration] = registrations
      if (registration) resolve(registration.registrationId)
    })
  })
  await browser.send('ServiceWorker.enable')
  await browser.send('ServiceWorker.deliverPushMessage', {
    origin: new URL(page.url()).origin,
    registrationId: await registered,
    data: JSON.stringify(message),
  })
  const readShown = () =>
    worker.evaluate(() => (globalThis as unknown as WorkerScope).shown)
  await expect
    .poll(readShown)
    .toMatchObject([{ title: message.title, body: message.body }])

  await worker.evaluate(() => {
    const scope = globalThis as unknown as WorkerScope
    const pressed = Object.assign(new Event('notificationclick'), {
      notification: { ...scope.shown[0], close: () => undefined },
      waitUntil: () => undefined,
    })
    scope.dispatchEvent(pressed)
  })
  await expectHeading(page, 'Ringkasan harian')
  await expect(page).toHaveURL(/\/daily-summary\?day=/)
})
