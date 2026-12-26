export const labelSize = { width: 320, height: 240 }
export const mostCopies = 999

const setUp = 'SIZE 40 mm,30 mm\r\nGAP 2 mm,0 mm\r\nDIRECTION 0\r\nCLS\r\n'
const bytesPerRow = labelSize.width / 8
const lightestBlack = 150

export function toDots(rgba: Uint8ClampedArray) {
  const dots = new Uint8Array(rgba.length / 32)
  for (let pixel = 0; pixel < rgba.length / 4; pixel++) {
    const [red = 255, green = 255, blue = 255, alpha = 255] = rgba.subarray(
      pixel * 4,
      pixel * 4 + 4,
    )
    const ink = 0.299 * red + 0.587 * green + 0.114 * blue
    const brightness = 255 - ((255 - ink) * alpha) / 255
    if (brightness >= lightestBlack) {
      const at = Math.floor(pixel / 8)
      dots[at] = (dots[at] ?? 0) | (128 >> (pixel % 8))
    }
  }
  return dots
}

export function labelJob(dots: Uint8Array, copies: number) {
  const write = (text: string) => new TextEncoder().encode(text)
  return Uint8Array.from([
    ...write(`${setUp}BITMAP 0,0,${bytesPerRow},${labelSize.height},0,`),
    ...dots,
    ...write(`\r\nPRINT 1,${copies}\r\n`),
  ])
}

export function readCopies(typed: string) {
  const copies = /^\d{1,3}$/.test(typed.trim()) ? Number(typed) : 0
  return copies >= 1 && copies <= mostCopies ? copies : null
}
