import { expect, test } from '@playwright/test'
import { runSql } from '../run-sql'
import { expectToFit, openAccount, signInAsStaff } from './accounts-helpers'

test('staff report a problem from the account page', async ({ page }, testInfo) => {
  await signInAsStaff(page)
  await openAccount(page)
  await page.getByRole('button', { name: 'Laporkan masalah' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expectToFit(page, testInfo, 'report-problem')

  const text = `Tombolnya diam ${testInfo.project.name} ${Date.now()}`
  await page.getByLabel('Apa yang terjadi?').fill(text)
  await page.getByRole('button', { name: 'Kirim' }).click()
  await expect(page.getByText('Laporan terkirim')).toBeVisible()
  await expect(page.getByRole('dialog')).toBeHidden()
  expect(
    runSql(
      `select screen, status from public.problem_reports where description = '${text}'`,
    ),
  ).toBe('/|new')
})
