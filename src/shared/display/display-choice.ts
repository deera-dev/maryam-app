import { useState } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'

export const themeChoices = ['system', 'light', 'dark'] as const
export type ThemeChoice = (typeof themeChoices)[number]

const themeKey = 'maryam-theme'
const largeTextKey = 'maryam-large-text'

function readTheme(): ThemeChoice {
  const kept = readFromDevice(themeKey)
  return themeChoices.find((choice) => choice === kept) ?? 'system'
}

function readLargeText() {
  return readFromDevice(largeTextKey) === 'yes'
}

export function matchBrowserBar() {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      'content',
      getComputedStyle(document.documentElement).getPropertyValue('--satin-deep'),
    )
}

export function applyDisplayChoice() {
  const { dataset } = document.documentElement
  const theme = readTheme()
  if (theme === 'system') delete dataset.theme
  else dataset.theme = theme
  if (readLargeText()) dataset.text = 'large'
  else delete dataset.text
  matchBrowserBar()
}

export function useDisplayChoice() {
  const [choice, setChoice] = useState({ theme: readTheme(), largeText: readLargeText() })

  function change(next: Partial<typeof choice>) {
    const changed = { ...choice, ...next }
    keepOnDevice(themeKey, changed.theme === 'system' ? null : changed.theme)
    keepOnDevice(largeTextKey, changed.largeText ? 'yes' : null)
    setChoice(changed)
    applyDisplayChoice()
  }

  return { ...choice, change }
}
