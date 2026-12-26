import { callFunction } from '@/lib/call-function'
import type { AppClient } from '@/lib/supabase'
import type { Paper } from './paper'

type Qz = typeof import('qz-tray')

let opened: { client: AppClient; qz: Promise<Qz> } | undefined

function loadQz(client: AppClient) {
  if (opened?.client !== client) opened = { client, qz: prepareQz(client) }
  return opened.qz
}

async function prepareQz(client: AppClient) {
  const loaded = await import('qz-tray')
  const qz = 'default' in loaded ? (loaded.default as Qz) : loaded
  const certificate = callFunction(client, 'sign-print', { step: 'certificate' })
    .then((answer): string => answer.certificate ?? '')
    .catch(() => '')
  qz.security.setCertificatePromise((resolve) => certificate.then(resolve))
  qz.security.setSignatureAlgorithm('SHA512')
  qz.security.setSignaturePromise((data) => (resolve, reject) => {
    certificate
      .then((known) =>
        known ? callFunction(client, 'sign-print', { step: 'sign', data }) : null,
      )
      .then((answer) => resolve(answer?.signature ?? ''))
      .catch(reject)
  })
  return qz
}

const failure = (code: string) => () => {
  throw Object.assign(new Error(code), { code })
}

async function connect(client: AppClient) {
  const qz = await loadQz(client)
  if (!qz.websocket.isActive()) {
    await qz.websocket.connect({ host: 'localhost', usingSecure: true })
  }
  return qz
}

export async function listPrinters(client: AppClient) {
  const qz = await connect(client)
  const found = await qz.printers.find()
  return Array.isArray(found) ? found : [found]
}

export async function sendPdf(
  client: AppClient,
  printer: string,
  { pdf, paper, name }: { pdf: string; paper: Paper; name: string },
) {
  const qz = await connect(client)
  const size = {
    width: Math.min(paper.width, paper.height),
    height: Math.max(paper.width, paper.height),
    custom: paper.use !== 'report',
  }
  const config = qz.configs.create(printer, {
    size,
    units: 'mm',
    orientation: 'portrait',
    margins: 0,
    scaleContent: true,
    colorType: paper.isDotMatrix ? 'blackwhite' : 'color',
    interpolation: paper.isDotMatrix ? 'nearest-neighbor' : 'bicubic',
    jobName: name,
  })
  await qz.print(config, [{ type: 'pixel', format: 'pdf', flavor: 'base64', data: pdf }])
}

export async function sendCommands(
  client: AppClient,
  printer: string,
  { commands, name }: { commands: Uint8Array; name: string },
) {
  const qz = await connect(client).catch(failure('qz_away'))
  const data = btoa(Array.from(commands, (byte) => String.fromCharCode(byte)).join(''))
  await qz
    .print(qz.configs.create(printer, { jobName: name }), [
      { type: 'raw', format: 'command', flavor: 'base64', data },
    ])
    .catch(failure('qz_refused'))
}
