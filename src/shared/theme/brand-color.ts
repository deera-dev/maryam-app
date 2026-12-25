import { type Oklch, toHex, toLinear, toOklch } from './oklch'

export const defaultBrandColor = '#6d1f3c'

const onSatin = '#ffffff'
const readable = 4.5
const fullColor = 0.1

function luminance(hex: string) {
  const [red, green, blue] = toLinear(hex)
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function contrast(first: string, second: string) {
  const [lighter = 0, darker = 0] = [luminance(first), luminance(second)].sort(
    (a, b) => b - a,
  )
  return (lighter + 0.05) / (darker + 0.05)
}

function shiftUntil(color: Oklch, step: number, isEnough: (shade: string) => boolean) {
  let { lightness } = color
  while (lightness > 0 && lightness < 1) {
    const shade = toHex({ ...color, lightness })
    if (isEnough(shade)) return shade
    lightness += step
  }
  return toHex({ ...color, lightness: step > 0 ? 1 : 0 })
}

export function brandTheme(color: string | null | undefined) {
  const hex = color && /^#[0-9a-f]{6}$/i.test(color) ? color : defaultBrandColor
  const brand = toOklch(hex)
  const strength = Math.min(1, brand.chroma / fullColor)
  const tint = (lightness: number, chroma: number) =>
    toHex({ ...brand, lightness, chroma: chroma * strength })
  const vivid = (lightness: number, chroma: number) => ({
    ...brand,
    lightness,
    chroma: Math.max(brand.chroma, chroma * strength),
  })
  const satin = (needed: number, chroma: number) =>
    shiftUntil(vivid(0.7, chroma), -0.005, (shade) => contrast(onSatin, shade) >= needed)
  const wash = [tint(0.925, 0.03), tint(0.3, 0.085)] as const
  const deep = [satin(8.6, 0.145), satin(9.4, 0.135)] as const

  return {
    background: [tint(0.973, 0.012), tint(0.155, 0.045)],
    card: ['#ffffff', tint(0.235, 0.07)],
    wash,
    border: [tint(0.88, 0.04), tint(0.36, 0.085)],
    'field-border': [tint(0.6, 0.08), tint(0.6, 0.1)],
    foreground: [tint(0.21, 0.055), tint(0.97, 0.012)],
    'muted-foreground': [tint(0.42, 0.07), tint(0.82, 0.05)],
    primary: [
      deep[0],
      shiftUntil(vivid(0.6, 0.15), 0.01, (shade) => contrast(shade, wash[1]) >= readable),
    ],
    satin: [satin(5.5, 0.185), satin(6.4, 0.18)],
    'satin-deep': deep,
  } as const
}
