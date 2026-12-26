import type { z } from 'zod'
import { runAction } from '@/server'
import { appErrorOf } from '@/server/rejection'
import { err, ok, type Result } from '@/shared/lib/result'
import type { AppError } from '@/shared/types/errors'

type Request = { action: string; input: object }

export async function invokeAction<Schema extends z.ZodType>(
  functionName: string,
  schema: Schema,
  { action, input }: Request,
): Promise<Result<z.infer<Schema>, AppError>> {
  let answer: unknown
  try {
    answer = await runAction(functionName, action, input)
  } catch (error) {
    return err(appErrorOf(error))
  }

  const parsed = schema.safeParse(answer)
  if (!parsed.success) {
    return err({
      kind: 'validation',
      message: `Response from "${functionName}" did not match the expected contract`,
      issues: parsed.error.issues.map(
        (issue) => `${issue.path.join('.')}: ${issue.message}`,
      ),
    })
  }
  return ok(parsed.data)
}
