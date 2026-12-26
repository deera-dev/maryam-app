import { labelSize, toDots } from './label-job'

export type LabelText = { code: string; sizes: string[] }
export type MeasureText = (text: string, size: number) => number

const margin = 8
const lineSpacing = 1.05
const largestSizeText = 30
const smallestOneLine = 20
const smallestText = 10
const mostWidth = labelSize.width - margin * 2

type FittedText = { lines: string[]; size: number }

function fitText(lines: string[], height: number, measure: MeasureText): FittedText {
  let size = Math.floor(height / lines.length / lineSpacing)
  while (size > smallestText && lines.some((line) => measure(line, size) > mostWidth)) {
    size -= 1
  }
  return { lines, size }
}

export function fitCode(code: string, height: number, measure: MeasureText) {
  const words = code.toUpperCase().split(/\s+/)
  return words
    .slice(1)
    .map((_, cut) => [words.slice(0, cut + 1).join(' '), words.slice(cut + 1).join(' ')])
    .map((lines) => fitText(lines, height, measure))
    .reduce(
      (best, next) => (next.size > best.size ? next : best),
      fitText([words.join(' ')], height, measure),
    )
}

export function fitSizes(sizes: string[], measure: MeasureText) {
  const join = (part: string[]) => part.join(' · ').toUpperCase()
  const height = largestSizeText * lineSpacing
  const oneLine = fitText([join(sizes)], height, measure)
  if (oneLine.size >= smallestOneLine || sizes.length < 2) return oneLine
  const half = Math.ceil(sizes.length / 2)
  return fitText(
    [join(sizes.slice(0, half)), join(sizes.slice(half))],
    height * 2,
    measure,
  )
}

export function drawLabel({ code, sizes }: LabelText) {
  const canvas = document.createElement('canvas')
  canvas.width = labelSize.width
  canvas.height = labelSize.height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser cannot draw a label')
  const setFont = (size: number) => {
    context.font = `bold ${size}px Arial, Helvetica, Roboto, sans-serif`
  }
  const measure: MeasureText = (text, size) => {
    setFont(size)
    return context.measureText(text).width
  }
  const write = ({ lines, size }: FittedText, middle: number) => {
    setFont(size)
    const lineHeight = size * lineSpacing
    lines.forEach((line, index) => {
      const row = index - (lines.length - 1) / 2
      context.fillText(line, labelSize.width / 2, middle + row * lineHeight)
    })
  }

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, labelSize.width, labelSize.height)
  context.fillStyle = '#000000'
  context.textAlign = 'center'
  context.textBaseline = 'middle'

  const below = sizes.length > 0 ? fitSizes(sizes, measure) : null
  const belowHeight = below ? below.lines.length * below.size * lineSpacing + 14 : 0
  const line = labelSize.height - margin - belowHeight
  if (below) {
    context.fillRect(margin * 3, line, labelSize.width - margin * 6, 3)
    write(below, line + belowHeight / 2 + 3)
  }
  const codeHeight = line - margin * 2
  write(fitCode(code, codeHeight, measure), margin + codeHeight / 2)
  return {
    picture: canvas.toDataURL('image/png'),
    dots: toDots(context.getImageData(0, 0, labelSize.width, labelSize.height).data),
  }
}
