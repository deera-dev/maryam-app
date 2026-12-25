import { readErrorCode } from '@/shared/error-messages'

type Duplicate = { constraint?: string }

export function findDuplicate<Field extends Duplicate>(
  error: unknown,
  duplicates: Field | Field[] = [],
) {
  if (readErrorCode(error) !== '23505') return undefined
  const text = String((error as { message?: unknown }).message)
  return [duplicates]
    .flat()
    .find(({ constraint }) => !constraint || text.includes(constraint)) as
    | Field
    | undefined
}
