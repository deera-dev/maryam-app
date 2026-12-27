import type { Page } from '@playwright/test'

export async function openBook(page: Page, role: string) {
  await page.goto(`/print/guide?role=${role}`)
  await page.locator('[data-printed-guide]').first().waitFor()
  await page.waitForLoadState('networkidle')
  await page.evaluate(() => document.fonts.ready)
}

export function cutParts(page: Page) {
  return page
    .locator('[data-printed-guide], [data-printed-contents]')
    .evaluateAll((parts) =>
      parts
        .filter(
          (part) =>
            part.scrollHeight > part.clientHeight + 1 ||
            part.scrollWidth > part.clientWidth + 1,
        )
        .map((part) => part.id || 'contents'),
    )
}

export function wrongPageNumbers(page: Page) {
  return page.locator('[data-print-sheet]').evaluateAll((sheets) => {
    const wrong: string[] = []
    for (const [place, sheet] of sheets.entries()) {
      const shown = sheet.querySelector('footer')?.textContent
      const right = `Halaman ${place + 1} dari ${sheets.length}`
      if (shown !== right) wrong.push(`${shown} on page ${place + 1}`)
      for (const link of sheet.querySelectorAll<HTMLAnchorElement>(
        '[data-printed-contents] a',
      )) {
        const target = document.getElementById(link.hash.slice(1))
        const page = sheets.findIndex((other) => target && other.contains(target)) + 1
        if (link.lastElementChild?.textContent !== String(page))
          wrong.push(`${link.textContent} is on page ${page}`)
      }
    }
    return wrong
  })
}
