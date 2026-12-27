import { mkdirSync } from 'node:fs'
import { expect, type Page, test } from '@playwright/test'
import { guideRoles } from '@/app/guide/guide-search'
import { cutParts, openBook, wrongPageNumbers } from '../guide-book'
import { signIn } from './sign-in'

const folder = 'guide-pdf'
const quality = 0.85

mkdirSync(folder, { recursive: true })

function shrinkPictures(page: Page) {
  return page.locator('[data-printed-guide] img').evaluateAll(
    (pictures, level) =>
      Promise.all(
        (pictures as HTMLImageElement[]).map(async (picture) => {
          await picture.decode()
          const canvas = document.createElement('canvas')
          canvas.width = picture.naturalWidth
          canvas.height = picture.naturalHeight
          canvas.getContext('2d')?.drawImage(picture, 0, 0)
          picture.src = canvas.toDataURL('image/jpeg', level)
          await picture.decode()
        }),
      ),
    quality,
  )
}

for (const role of guideRoles) {
  test(role, async ({ page }) => {
    await signIn(page, 'dewi')
    await openBook(page, role)
    expect(await cutParts(page)).toEqual([])
    expect(await wrongPageNumbers(page)).toEqual([])
    await shrinkPictures(page)
    const chosen = page.getByLabel('Panduan untuk').locator('option:checked')
    await page.pdf({
      path: `${folder}/Panduan ${await chosen.textContent()}.pdf`,
      preferCSSPageSize: true,
      printBackground: true,
      outline: true,
      tagged: true,
    })
  })
}
