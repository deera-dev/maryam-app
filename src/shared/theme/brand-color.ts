import { type Oklch, toHex, toLinear, toOklch } from './oklch'

export const defaultBrandColor = '#be638a'

const white = '#ffffff'
const readable = 4.5
const visible = 3
const fullColor = 0.1
const darkestFold = 0.36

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

function weave(shine: string, fold: string) {
  const layers = [1, 3, 5].map((start) => {
    const [high = 0, low = 0] = [shine, fold].map(
      (hex) => Number.parseInt(hex.slice(start, start + 2), 16) / 255,
    )
    const reach = Math.max(0, high - low) / (1 - darkestFold)
    const lift = low - darkestFold * reach
    return [lift < 1 ? reach / (1 - lift) : 0, lift] as const
  })
  const [cloth, lift] = [0, 1].map(
    (layer) =>
      `#${layers
        .map((pair) => Math.round(Math.min(1, pair[layer] ?? 0) * 255))
        .map((channel) => channel.toString(16).padStart(2, '0'))
        .join('')}`,
  )
  return [cloth ?? white, lift ?? white] as const
}

export function brandTheme(color: string | null | undefined) {
  const hex = color && /^#[0-9a-f]{6}$/i.test(color) ? color : defaultBrandColor
  const brand = toOklch(hex)
  const strength = Math.min(1, brand.chroma / fullColor)
  const softStrength = Math.min(1, strength * 1.5)
  const tint = (lightness: number, chroma: number) =>
    toHex({ ...brand, lightness, chroma: chroma * strength })
  const soft = (lightness: number, chroma: number) =>
    toHex({ ...brand, lightness, chroma: chroma * softStrength })
  const vivid = (lightness: number, chroma: number) => ({
    ...brand,
    lightness,
    chroma: Math.max(brand.chroma, chroma * strength),
  })
  const rich = (lightness: number, chroma: number) => ({
    ...brand,
    lightness,
    chroma: chroma * softStrength,
  })
  const satin = (needed: number, chroma: number) =>
    shiftUntil(vivid(0.7, chroma), -0.005, (shade) => contrast(white, shade) >= needed)
  const background = soft(0.99, 0.006)
  const wash = [soft(0.95, 0.026), tint(0.3, 0.085)] as const
  const accent = shiftUntil(
    rich(0.66, 0.175),
    -0.004,
    (shade) => contrast(white, shade) >= 4.6,
  )
  const [satinCloth, satinLift] = weave(soft(0.955, 0.03), soft(0.872, 0.07))
  const [actionCloth, actionLift] = weave(
    accent,
    toHex({ ...toOklch(accent), lightness: toOklch(accent).lightness - 0.03 }),
  )
  const [tileCloth, tileLift] = weave(soft(0.975, 0.015), soft(0.92, 0.043))

  return {
    background: [background, tint(0.155, 0.045)],
    card: [white, tint(0.235, 0.07)],
    wash,
    border: [soft(0.9, 0.035), tint(0.36, 0.085)],
    'field-border': [
      shiftUntil(
        rich(0.68, 0.07),
        -0.005,
        (shade) => contrast(shade, background) >= visible,
      ),
      tint(0.6, 0.1),
    ],
    foreground: [soft(0.27, 0.085), tint(0.97, 0.012)],
    'muted-foreground': [soft(0.44, 0.085), tint(0.82, 0.05)],
    primary: [
      shiftUntil(
        rich(0.6, 0.16),
        -0.004,
        (shade) => contrast(shade, wash[0]) >= readable,
      ),
      shiftUntil(vivid(0.6, 0.15), 0.01, (shade) => contrast(shade, wash[1]) >= readable),
    ],
    accent: [accent, satin(6.4, 0.18)],
    action: [actionCloth, satin(6.4, 0.18)],
    'action-lift': [actionLift, '#000000'],
    bar: [soft(0.915, 0.05), satin(9.4, 0.135)],
    satin: [satinCloth, satin(6.4, 0.18)],
    'satin-lift': [satinLift, '#000000'],
    tile: [tileCloth, satin(6.4, 0.18)],
    'tile-deep': [tileCloth, satin(9.4, 0.135)],
    'tile-lift': [tileLift, '#000000'],
    'satin-deep': [satin(8.6, 0.145), satin(9.4, 0.135)],
  } as const
}
