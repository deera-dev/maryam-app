import { useSyncExternalStore } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'

type InstallPrompt = Event & { prompt: () => Promise<unknown> }
export type InstallWay = 'prompt' | 'iphone' | 'android' | 'none'

const installedKey = 'maryam-installed'
const listeners = new Set<() => void>()
let browserPrompt: InstallPrompt | null = null

function changePrompt(next: InstallPrompt | null) {
  browserPrompt = next
  for (const listener of listeners) listener()
}

export function watchInstall() {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    keepOnDevice(installedKey, null)
    changePrompt(event as InstallPrompt)
  })
  window.addEventListener('appinstalled', () => {
    keepOnDevice(installedKey, 'yes')
    changePrompt(null)
  })
}

export function askToInstall() {
  const asked = browserPrompt
  changePrompt(null)
  return asked?.prompt()
}

function readInstallWay(): InstallWay {
  const { userAgent, maxTouchPoints } = navigator
  const opensAsApp =
    window.matchMedia('(display-mode: standalone)').matches ||
    ('standalone' in navigator && navigator.standalone === true)
  if (opensAsApp) return 'none'
  if (browserPrompt) return 'prompt'
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'iphone'
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return 'iphone'
  if (/Android/.test(userAgent) && readFromDevice(installedKey) === null) return 'android'
  return 'none'
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useInstallWay() {
  return useSyncExternalStore(subscribe, readInstallWay)
}
