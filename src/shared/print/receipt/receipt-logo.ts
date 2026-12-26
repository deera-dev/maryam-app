import { maryamPetals, maryamSize } from '@/shared/brand/maryam-mark'
import { toDots } from '../label/label-job'
import type { ReceiptLogo } from './receipt-job'

const logoWidth = 128

export function drawReceiptLogo(): ReceiptLogo {
  const height = Math.round((logoWidth * maryamSize.height) / maryamSize.width)
  const canvas = document.createElement('canvas')
  canvas.width = logoWidth
  canvas.height = height
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser cannot draw a logo')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, logoWidth, height)
  context.fillStyle = '#000000'
  context.scale(logoWidth / maryamSize.width, height / maryamSize.height)
  for (const petal of maryamPetals) context.fill(new Path2D(petal))
  const white = toDots(context.getImageData(0, 0, logoWidth, height).data)
  return { dots: white.map((dots) => ~dots), bytesPerRow: logoWidth / 8 }
}
