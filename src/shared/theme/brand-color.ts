export const defaultBrandColor = '#6d1f3c'

const lightWash = '#ede5e8'
const darkWash = '#33222a'
const onSatin = '#ffffff'
const readable = 4.5
const brightestFold = 0.6
const darkestSoftFold = 0.83

type Rgb = [number, number, number]

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16)
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255]
}

function toHex(rgb: Rgb) {
  return `#${rgb.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`
}

function luminance(hex: string) {
  const [red, green, blue] = toRgb(hex).map((channel) => {
    const share = channel / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue
}

export function contrast(first: string, second: string) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05)
}

function mix(hex: string, target: 0 | 255, share: number) {
  return toHex(toRgb(hex).map((channel) => channel + (target - channel) * share) as Rgb)
}

function shiftUntil(hex: string, target: 0 | 255, isEnough: (shade: string) => boolean) {
  for (let step = 0; step <= 50; step++) {
    const shade = mix(hex, target, step / 50)
    if (isEnough(shade)) return shade
  }
  return mix(hex, target, 1)
}

export function satinFold(hex: string) {
  return toHex(
    toRgb(hex).map((channel) => {
      const share = channel / 255
      return 255 * (1 - 2 * (1 - share) * (1 - brightestFold))
    }) as Rgb,
  )
}

export function softFold(hex: string) {
  return mix(hex, 0, 1 - darkestSoftFold)
}

export function brandShades(hex: string | null | undefined) {
  const color = hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : defaultBrandColor
  const light = shiftUntil(color, 0, (shade) => contrast(shade, lightWash) >= readable)
  const dark = shiftUntil(color, 255, (shade) => contrast(shade, darkWash) >= 6)
  const satinLight = shiftUntil(
    color,
    0,
    (shade) => contrast(onSatin, satinFold(shade)) >= 5.5,
  )
  const satinDark = shiftUntil(
    color,
    0,
    (shade) => contrast(onSatin, satinFold(shade)) >= 9,
  )
  return {
    light,
    dark,
    satinLight,
    satinDark,
    softLight: shiftUntil(
      mix(satinLight, 255, 0.84),
      255,
      (shade) => contrast(satinLight, softFold(shade)) >= readable,
    ),
    softDark: satinDark,
  }
}
