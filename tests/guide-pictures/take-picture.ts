import { writeFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'
import { readLocalSupabase } from '../local-supabase'
import { runSql } from '../run-sql'
import { find, type Person, type Shot } from './shot'

const password = 'a-long-enough-password'
const quality = 0.82

function idOf(kind: string, name: string) {
  return runSql(`select id from guide.ids where kind = '${kind}' and name = '${name}'`)
}

async function signIn(page: Page, who: Person, isFirstTime = false) {
  const { API_URL, PUBLISHABLE_KEY } = readLocalSupabase()
  const answer = await page.request.post(`${API_URL}/auth/v1/token?grant_type=password`, {
    headers: { apikey: PUBLISHABLE_KEY },
    data: { email: `${idOf('user', who)}@staff.invalid`, password },
  })
  await page.addInitScript(
    ([session, hints, read]) => {
      Object.defineProperty(Notification, 'permission', { get: () => 'default' })
      localStorage.setItem('sb-127-auth-token', session ?? '')
      localStorage.setItem(hints ?? '', read ?? '')
    },
    [
      await answer.text(),
      `maryam-hints-read:${who}`,
      isFirstTime ? '' : 'firstGuide,production,handIns,sale',
    ],
  )
}

function showDatesInOrder() {
  for (const field of document.querySelectorAll<HTMLInputElement>('input[type="date"]')) {
    const shown = field.value.split('-').reverse().join('/')
    field.type = 'text'
    field.value = shown
  }
}

function boxOf(element: Element) {
  const whole = element.matches('a, button, label, section')
    ? element
    : element.closest('a, button, fieldset, td, dl > div, li, tr')
  const shown = element.matches('legend') ? element.parentElement : whole
  const { x, y, width, height } = (shown ?? element).getBoundingClientRect()
  return { x, y, width, height }
}

type Mark = { step: number; x: number; y: number; width: number; height: number }

function drawMarks(marks: Mark[]) {
  for (const { step, x, y, width, height } of marks) {
    const frame = document.createElement('div')
    frame.style.cssText = `position:fixed;z-index:${90 + step};left:${x - 4}px;top:${y - 4}px;width:${width + 8}px;height:${height + 8}px;border:3px solid;border-radius:20px;pointer-events:none`
    const badge = document.createElement('div')
    badge.className = 'bg-main text-on-main font-bold'
    badge.textContent = String(step)
    badge.style.cssText = `position:absolute;display:flex;align-items:center;justify-content:center;left:${Math.max(-16, 6 - x)}px;top:-20px;width:30px;height:30px;border-radius:99px;border:2.5px solid white;font-size:16px`
    frame.append(badge)
    document.body.append(frame)
    frame.style.borderColor = getComputedStyle(badge).backgroundColor
  }
}

async function toWebp(page: Page, png: Buffer) {
  const picture = await page.evaluate(
    async ([source, level]) => {
      const image = new Image()
      image.src = `data:image/png;base64,${source}`
      await image.decode()
      const canvas = document.createElement('canvas')
      canvas.width = image.width
      canvas.height = image.height
      canvas.getContext('2d')?.drawImage(image, 0, 0)
      return canvas.toDataURL('image/webp', level)
    },
    [png.toString('base64'), quality] as const,
  )
  return Buffer.from(picture.split(',')[1] ?? '', 'base64')
}

export async function takePicture(page: Page, topic: string, shot: Shot) {
  const { who, path, about, before, from, marks, firstTime } = shot
  if (who) await signIn(page, who, firstTime)
  await page.goto(about ? path.replace('$id', idOf(...about)) : path)
  await expect(page.locator('[data-loading]')).toHaveCount(0)
  await page.waitForLoadState('networkidle')
  for (const act of before ?? []) await act(page)
  await page.waitForLoadState('networkidle')
  if (from) {
    await (await find(page, from)).evaluate((element) => {
      window.scrollBy(0, element.getBoundingClientRect().top - 60)
    })
  }
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.mouse.move(0, 0)
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 15_000 })
  await page.waitForTimeout(700)

  const boxes: Mark[] = []
  for (const [step, target] of Object.entries(marks)) {
    const place = await find(page, target)
    await expect(place, `step ${step} of ${topic}`).toBeInViewport()
    const box = await place.evaluate(boxOf)
    boxes.push({ step: Number(step), ...box })
  }
  await page.evaluate(drawMarks, boxes)
  await page.evaluate(showDatesInOrder)
  const png = await page.screenshot({ animations: 'disabled' })
  writeFileSync(`src/app/guide/pictures/${topic}.webp`, await toWebp(page, png))
}
