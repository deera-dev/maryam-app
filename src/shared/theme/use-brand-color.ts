import { useEffect } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { matchBrowserBar } from '@/shared/display/display-choice'
import { brandShades } from './brand-color'

const rememberedKey = 'maryam-brand-color'

const properties = {
  '--brand-light': 'light',
  '--brand-dark': 'dark',
  '--satin-light': 'satinLight',
  '--satin-dark': 'satinDark',
  '--satin-soft-light': 'softLight',
  '--satin-soft-dark': 'softDark',
} as const

export function applyBrandColor(color: string | null) {
  const shades = brandShades(color)
  const { style } = document.documentElement
  for (const [property, shade] of Object.entries(properties)) {
    style.setProperty(property, shades[shade])
  }
}

export function applyRememberedBrandColor() {
  applyBrandColor(readFromDevice(rememberedKey))
}

export function useBrandColor(color: string | null) {
  useEffect(() => {
    applyBrandColor(color)
    matchBrowserBar()
    keepOnDevice(rememberedKey, color)
  }, [color])
}
