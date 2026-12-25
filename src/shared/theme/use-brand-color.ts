import { useEffect } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { matchBrowserBar } from '@/shared/display/display-choice'
import { brandTheme } from './brand-color'

const rememberedKey = 'maryam-brand-color'

export function applyBrandColor(color: string | null) {
  const { style } = document.documentElement
  for (const [name, [light, dark]] of Object.entries(brandTheme(color))) {
    style.setProperty(`--${name}-light`, light)
    style.setProperty(`--${name}-dark`, dark)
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
