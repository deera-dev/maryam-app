import { maryamPetals, maryamSize } from '@/shared/brand/maryam-mark'
import { blankCanvas } from '../blank-canvas'
import type { ReceiptLogo } from './receipt-job'

const logoWidth = 128

export const receiptLogoSize = {
  width: logoWidth,
  height: Math.round((logoWidth * maryamSize.height) / maryamSize.width),
}

export function paintReceiptLogo(context: CanvasRenderingContext2D, left: number) {
  const { width, height } = receiptLogoSize
  context.save()
  context.translate(left, 0)
  context.scale(width / maryamSize.width, height / maryamSize.height)
  for (const petal of maryamPetals) context.fill(new Path2D(petal))
  context.restore()
}

export function drawReceiptLogo(): ReceiptLogo {
  const { width, height } = receiptLogoSize
  const { context, read } = blankCanvas(width, height)
  paintReceiptLogo(context, 0)
  return { dots: read().map((dots) => ~dots), bytesPerRow: width / 8 }
}
