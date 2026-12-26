import { errorTexts } from './error-texts'
import { messages } from './messages'

const documentNumber = /^[A-Z]{2,5}-\d{4}-\d{4,}$/
const connectionErrors = ['AuthRetryableFetchError', 'FunctionsFetchError']

function readField(error: unknown, field: 'code' | 'name' | 'message' | 'details') {
  if (typeof error !== 'object' || error === null || !(field in error)) return ''
  return String((error as Record<string, unknown>)[field])
}

export function readErrorCode(error: unknown) {
  return readField(error, 'code')
}

export function isConnectionError(error: unknown) {
  return (
    connectionErrors.includes(readField(error, 'name')) ||
    /failed to fetch|load failed|networkerror/i.test(readField(error, 'message'))
  )
}

function explain(error: unknown): string {
  const known = errorTexts[readErrorCode(error)]
  if (known) return known
  return isConnectionError(error) ? messages.error.offline : messages.error.generic
}

export function describeError(error: unknown): string {
  const refused = readField(error, 'details')
  return documentNumber.test(refused) ? `${refused}: ${explain(error)}` : explain(error)
}

export function isExpectedError(error: unknown) {
  return explain(error) !== messages.error.generic
}
