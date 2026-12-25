import { describeError } from '@/shared/error-messages'

export function FormError({ error }: { error: unknown }) {
  if (!error) return null
  return (
    <p role="alert" className="text-destructive">
      {describeError(error)}
    </p>
  )
}
