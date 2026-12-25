import { z } from 'zod'
import { optionalPhone, requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'

const texts = messages.worker

export type WorkKind = keyof typeof texts.kinds
type AccountKind = keyof typeof texts.accountKinds

export const workKinds = Object.keys(texts.kinds) as WorkKind[]

export function readKinds(content: string) {
  return workKinds.filter((kind) => content.split(',').includes(kind))
}

const optionalText = (longest: number) =>
  z.string().trim().max(longest, messages.check.tooLong)

export const workerRules = z
  .object({
    code: requiredText(20)
      .toUpperCase()
      .regex(/^[A-Z0-9][A-Z0-9 ./-]*$/, texts.checkCode),
    name: requiredText(100),
    kinds: z
      .string()
      .transform(readKinds)
      .refine((kinds) => kinds.length > 0, texts.checkKinds),
    phone: optionalPhone,
    account_kind: z.string(),
    provider: optionalText(60),
    account_number: z.string().trim(),
    account_holder: optionalText(100),
    note: optionalText(500),
  })
  .superRefine((values, context) => {
    if (values.account_kind === '') return
    const check = (path: string, isFilled: boolean, message: string) => {
      if (!isFilled) context.addIssue({ code: 'custom', path: [path], message })
    }
    const digits = values.account_number.replace(/\D/g, '')
    check('provider', values.provider !== '', messages.check.required)
    check(
      'account_number',
      digits.length >= 5 && digits.length <= 30,
      texts.checkAccountNumber,
    )
    check('account_holder', values.account_holder !== '', messages.check.required)
  })

export type WorkerInput = z.input<typeof workerRules>
export type WorkerOutput = z.output<typeof workerRules>

export function accountOf(values: WorkerOutput) {
  const { account_kind, provider, account_number, account_holder } = values
  if (account_kind === '') return {}
  return {
    account_kind: account_kind as AccountKind,
    provider,
    account_number,
    account_holder,
  }
}
