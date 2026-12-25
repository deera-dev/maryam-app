import { useEffect } from 'react'
import { keepOnDevice, readFromDevice } from '@/lib/device-storage'
import { brandShades } from './brand-color'

const rememberedKey = 'maryam-brand-color'

export function applyBrandColor(color: string | null) {
  const { light, dark } = brandShades(color)
  const { style } = document.documentElement
  style.setProperty('--brand-light', light)
  style.setProperty('--brand-dark', dark)
}

export function applyRememberedBrandColor() {
  applyBrandColor(readFromDevice(rememberedKey))
}

export function useBrandColor(color: string | null) {
  useEffect(() => {
    applyBrandColor(color)
    keepOnDevice(rememberedKey, color)
  }, [color])
}
