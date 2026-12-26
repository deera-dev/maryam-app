import { expect, it } from 'vitest'
import { signText } from './signature'

const algorithm = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-512' }

it('signs a print request the way QZ Tray checks it', async () => {
  const keys = await crypto.subtle.generateKey(
    { ...algorithm, modulusLength: 2048, publicExponent: Uint8Array.from([1, 0, 1]) },
    true,
    ['sign', 'verify'],
  )
  const exported = Buffer.from(
    await crypto.subtle.exportKey('pkcs8', keys.privateKey),
  ).toString('base64')
  const lines = exported.match(/.{1,64}/g)?.join('\r\n')
  const label = (edge: string) => `-----${edge} ${'PRIVATE KEY'}-----`
  const pem = `${label('BEGIN')}\r\n${lines}\r\n${label('END')}\r\n`

  const signature = Buffer.from(await signText(pem, 'print this'), 'base64')
  const check = (text: string) =>
    crypto.subtle.verify(algorithm, keys.publicKey, signature, Buffer.from(text))
  expect(await check('print this')).toBe(true)
  expect(await check('print that')).toBe(false)
})
