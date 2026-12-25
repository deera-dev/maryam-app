import { messages } from './messages'

const byCode: Record<string, string> = {
  invalid_credentials: messages.error.wrongCredentials,
  email_not_confirmed: messages.error.emailNotConfirmed,
  too_many_attempts: messages.error.tooManyAttempts,
  over_request_rate_limit: messages.error.tooManyAttempts,
  over_email_send_rate_limit: messages.error.tooManyEmails,
  email_address_invalid: messages.error.emailRefused,
  weak_password: messages.error.weakPassword,
  same_password: messages.error.samePassword,
  session_not_found: messages.error.sessionEnded,
  session_expired: messages.error.sessionEnded,
  '42501': messages.error.notAllowed,
  SF001: messages.error.staffNeedsRole,
  SF002: messages.error.staffAlreadyChanged,
  SF003: messages.error.ownAccess,
  DR001: messages.error.draftTaken,
  DR002: messages.error.draftGone,
}

const connectionErrors = ['AuthRetryableFetchError', 'FunctionsFetchError']

function readField(error: unknown, field: 'code' | 'name' | 'message') {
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

export function describeError(error: unknown): string {
  const known = byCode[readErrorCode(error)]
  if (known) return known
  return isConnectionError(error) ? messages.error.offline : messages.error.generic
}

export function isExpectedError(error: unknown) {
  return describeError(error) !== messages.error.generic
}
