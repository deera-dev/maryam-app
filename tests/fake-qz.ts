import { vi } from 'vitest'

type SignRequest = (data: string) => (resolve: (value: string) => void) => void

export function fakeQz(printers: string[]) {
  const state = {
    isRunning: true,
    isConnected: false,
    signRequest: undefined as SignRequest | undefined,
    readCertificate: undefined as
      | ((resolve: (value: string) => void) => void)
      | undefined,
  }
  const print = vi.fn(async (_config: unknown, _data: { data: string }[]) => {})
  const qz = {
    security: {
      setCertificatePromise: (read: typeof state.readCertificate) => {
        state.readCertificate = read
      },
      setSignatureAlgorithm: vi.fn(),
      setSignaturePromise: (sign: SignRequest) => {
        state.signRequest = sign
      },
    },
    websocket: {
      isActive: () => state.isConnected,
      connect: async () => {
        if (!state.isRunning) throw new Error('Unable to establish connection')
        state.isConnected = true
      },
    },
    printers: { find: async () => printers },
    configs: {
      create: (printer: string, options: object) => ({ printer, ...options }),
    },
    print,
  }
  return { state, print, module: { default: qz } }
}
