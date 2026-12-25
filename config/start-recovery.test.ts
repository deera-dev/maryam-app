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

const appFile = '/assets/index.js'

function failToLoad(tag: 'script' | 'img', address = appFile) {
  const file = document.createElement(tag)
  file.src = address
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

it.each(['https://static.example.com/beacon.js', '/cdn-cgi/scripts/example.js'])(
  'leaves the app alone when %s is refused',
  (address) => {
    startApp()
    failToLoad('script', address)
    vi.advanceTimersByTime(60_000)
    expect(document.querySelector('[role=status]')).toBeNull()
    expect(reload).not.toHaveBeenCalled()
  },
)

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
