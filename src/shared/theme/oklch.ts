type Triple = [number, number, number]
export type Oklch = { lightness: number; chroma: number; hue: number }

const toCone: [Triple, Triple, Triple] = [
  [0.4122214708, 0.5363325363, 0.0514459929],
  [0.2119034982, 0.6806995451, 0.1073969566],
  [0.0883024619, 0.2817188376, 0.6299787005],
]
const toLab: [Triple, Triple, Triple] = [
  [0.2104542553, 0.793617785, -0.0040720468],
  [1.9779984951, -2.428592205, 0.4505937099],
  [0.0259040371, 0.7827717662, -0.808675766],
]
const fromLab: [Triple, Triple, Triple] = [
  [1, 0.3963377774, 0.2158037573],
  [1, -0.1055613458, -0.0638541728],
  [1, -0.0894841775, -1.291485548],
]
const fromCone: [Triple, Triple, Triple] = [
  [4.0767416621, -3.3077115913, 0.2309699292],
  [-1.2684380046, 2.6097574011, -0.3413193965],
  [-0.0041960863, -0.7034186147, 1.707614701],
]

function multiply(matrix: [Triple, Triple, Triple], [x, y, z]: Triple) {
  return matrix.map(([a, b, c]) => a * x + b * y + c * z) as Triple
}

export function toLinear(hex: string) {
  const value = Number.parseInt(hex.slice(1), 16)
  return [value >> 16, value >> 8, value].map((channel) => {
    const share = (channel & 255) / 255
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
  }) as Triple
}

export function toOklch(hex: string): Oklch {
  const cone = multiply(toCone, toLinear(hex)).map(Math.cbrt) as Triple
  const [lightness, a, b] = multiply(toLab, cone)
  return { lightness, chroma: Math.hypot(a, b), hue: Math.atan2(b, a) }
}

function toChannels({ lightness, chroma, hue }: Oklch) {
  const lab: Triple = [lightness, chroma * Math.cos(hue), chroma * Math.sin(hue)]
  const cone = multiply(fromLab, lab).map((value) => value ** 3) as Triple
  return multiply(fromCone, cone).map((channel) =>
    channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055,
  )
}

export function toHex(color: Oklch): string {
  const channels = toChannels(color)
  const isShown = channels.every((channel) => channel >= -0.002 && channel <= 1.002)
  if (!isShown && color.chroma > 0.002) {
    return toHex({ ...color, chroma: color.chroma - 0.002 })
  }
  return `#${channels
    .map((channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255))
    .map((channel) => channel.toString(16).padStart(2, '0'))
    .join('')}`
}
