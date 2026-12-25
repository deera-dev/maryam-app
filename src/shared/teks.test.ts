import { expect, it } from 'vitest'
import { teks } from './teks'

function semuaKalimat(isi: unknown): string[] {
  if (typeof isi === 'string') return [isi]
  if (typeof isi !== 'object' || isi === null) return []
  return Object.values(isi).flatMap(semuaKalimat)
}

const dilarang = /berhasil|mohon maaf|silakan|kasir offline|!|\p{Extended_Pictographic}/iu

it.each(semuaKalimat(teks))('"%s" mengikuti aturan teks', (kalimat) => {
  expect(kalimat).not.toMatch(dilarang)
  expect(kalimat.trim()).toBe(kalimat)
  expect(kalimat).not.toBe('')
})
