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
}

const connectionErrors = ['AuthRetryableFetchError', 'FunctionsFetchError']

function readField(error: unknown, field: 'code' | 'name' | 'message') {
  if (typeof error !== 'object' || error === null || !(field in error)) return ''
  return String((error as Record<string, unknown>)[field])
}

export function describeError(error: unknown): string {
  const known = byCode[readField(error, 'code')]
  if (known) return known
  if (
    connectionErrors.includes(readField(error, 'name')) ||
    /failed to fetch|load failed|networkerror/i.test(readField(error, 'message'))
  ) {
    return messages.error.offline
  }
  return messages.error.generic
}

export function isExpectedError(error: unknown) {
  return describeError(error) !== messages.error.generic
}
