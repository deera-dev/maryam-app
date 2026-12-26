import { createDecipheriv, createECDH, hkdfSync, randomBytes } from 'node:crypto'
import { afterEach, expect, it, vi } from 'vitest'
import { generateVAPIDKeys } from 'web-push'
import type { Delivery } from './push-message'
import { sendPush } from './send-push'

afterEach(() => vi.unstubAllGlobals())

const phone = createECDH('prime256v1')
const phoneKey = phone.generateKeys()
const authSecret = randomBytes(16)
const { publicKey, privateKey } = generateVAPIDKeys()
const keys = { public: publicKey, private: privateKey }
const sender = 'https://example.supabase.co'

const delivery: Delivery = {
  id: 'd1',
  endpoint: 'https://fcm.googleapis.com/fcm/send/one',
  public_key: phoneKey.toString('base64url'),
  auth_secret: authSecret.toString('base64url'),
  notification_id: null,
  kind: null,
  summary_day: null,
  summary_counts: null,
}

function answer(status: number) {
  const send = vi.fn(
    async (_url: string, _request: RequestInit) => new Response(null, { status }),
  )
  vi.stubGlobal('fetch', send)
  return send
}

function openOnPhone(message: Buffer) {
  const salt = message.subarray(0, 16)
  const senderKey = message.subarray(21, 21 + (message[20] ?? 0))
  const sealed = message.subarray(21 + senderKey.length)
  const shared = hkdfSync(
    'sha256',
    phone.computeSecret(senderKey),
    authSecret,
    Buffer.concat([Buffer.from('WebPush: info\0'), phoneKey, senderKey]),
    32,
  )
  const derive = (name: string, length: number) =>
    Buffer.from(
      hkdfSync(
        'sha256',
        Buffer.from(shared),
        salt,
        `Content-Encoding: ${name}\0`,
        length,
      ),
    )
  const opener = createDecipheriv(
    'aes-128-gcm',
    derive('aes128gcm', 16),
    derive('nonce', 12),
  )
  opener.setAuthTag(sealed.subarray(-16))
  const opened = Buffer.concat([opener.update(sealed.subarray(0, -16)), opener.final()])
  return JSON.parse(opened.subarray(0, opened.lastIndexOf(2)).toString())
}

it('sends a message that only the phone can read', async () => {
  const send = answer(201)
  await expect(sendPush(delivery, keys, sender)).resolves.toBe('sent')
  const [address, request] = send.mock.calls[0] ?? []
  expect(address).toBe(delivery.endpoint)
  const headers = new Headers(request?.headers)
  expect(headers.get('content-encoding')).toBe('aes128gcm')
  expect(headers.get('ttl')).toBe('43200')
  expect(headers.get('urgency')).toBe('high')
  const body = Buffer.from(request?.body as Uint8Array)
  expect(body.toString()).not.toContain('Notifikasi')
  expect(openOnPhone(body)).toMatchObject({
    title: 'Notifikasi sudah menyala',
    path: '/notifications',
  })
})

it('signs the message with the key of the app', async () => {
  const send = answer(201)
  await sendPush(delivery, keys, sender)
  const signed = new Headers(send.mock.calls[0]?.[1].headers).get('authorization') ?? ''
  const [, token = '', key = ''] = /^vapid t=(.+), k=(.+)$/.exec(signed) ?? []
  expect(key).toBe(publicKey)
  const claims = JSON.parse(
    Buffer.from(token.split('.')[1] ?? '', 'base64url').toString(),
  )
  expect(claims).toMatchObject({ aud: 'https://fcm.googleapis.com', sub: sender })
})

it.each([404, 410])('notices a phone that is gone (%i)', async (status) => {
  answer(status)
  await expect(sendPush(delivery, keys, sender)).resolves.toBe('gone')
})

it('fails when the push service refuses, without naming the phone', async () => {
  answer(403)
  await expect(sendPush(delivery, keys, sender)).rejects.toThrow(
    /^Push service answered 403$/,
  )
})
