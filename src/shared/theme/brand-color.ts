export const defaultBrandColor = '#7a4b5d'

const lightField = '#f6f1f3'
const darkField = '#2a2226'
const readable = 4.5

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

function shiftUntilReadable(hex: string, surface: string, target: 0 | 255) {
  const original = toRgb(hex)
  for (let step = 0; step <= 50; step++) {
    const share = step / 50
    const shifted = toHex(
      original.map((channel) => channel + (target - channel) * share) as Rgb,
    )
    if (contrast(shifted, surface) >= readable) return shifted
  }
  return target === 0 ? '#000000' : '#ffffff'
}

export function brandShades(hex: string | null | undefined) {
  const color = hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : defaultBrandColor
  return {
    light: shiftUntilReadable(color, lightField, 0),
    dark: shiftUntilReadable(color, darkField, 255),
  }
}
