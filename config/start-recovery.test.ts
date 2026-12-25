import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const code = readFileSync('public/recover-start.js', 'utf8')
const reload = vi.fn()

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('location', { ...window.location, reload })
})

afterEach(() => {
  window.dispatchEvent(new Event('load'))
  vi.useRealTimers()
  vi.unstubAllGlobals()
  reload.mockReset()
  sessionStorage.clear()
  document.body.replaceChildren()
})

function startApp() {
  const script = document.createElement('script')
  script.dataset.starting = 'Sebentar'
  script.dataset.notStarted = 'Belum bisa dibuka'
  script.dataset.retry = 'Coba lagi'
  vi.spyOn(document, 'currentScript', 'get').mockReturnValue(script)
  new Function(code)()
}

function failToLoad(tag: 'script' | 'img') {
  const file = document.createElement(tag)
  document.body.append(file)
  file.dispatchEvent(new Event('error'))
}

it('opens the app again when one of its files is missing', () => {
  startApp()
  failToLoad('script')
  expect(document.querySelector('[role=status]')).toHaveTextContent('Sebentar')
  expect(reload).not.toHaveBeenCalled()
  vi.advanceTimersByTime(1000)
  expect(reload).toHaveBeenCalledOnce()
})

it('stops after five tries and offers a button', () => {
  sessionStorage.setItem('maryam-start-tries', '5')
  startApp()
  failToLoad('script')
  expect(document.querySelector('[role=alert]')).toHaveTextContent('Belum bisa dibuka')
  vi.advanceTimersByTime(60_000)
  expect(reload).not.toHaveBeenCalled()
  document.querySelector('button')?.click()
  expect(reload).toHaveBeenCalledOnce()
})

it('leaves an app that started alone', () => {
  sessionStorage.setItem('maryam-start-tries', '2')
  startApp()
  failToLoad('img')
  window.dispatchEvent(new Event('load'))
  failToLoad('script')
  vi.advanceTimersByTime(60_000)
  expect(reload).not.toHaveBeenCalled()
  expect(sessionStorage.getItem('maryam-start-tries')).toBeNull()
})
