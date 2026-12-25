import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { type ReactNode, useId } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { cn } from '@/shared/cn'
import { useCurrentStaff } from '@/shared/current-staff'
import { sendErrorsNow } from '@/shared/error-log/error-log'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { controlClasses } from '@/shared/ui/form-field'
import { Sheet } from '@/shared/ui/sheet'
import { readLastScreen } from './last-screen'

const reportRules = z.object({
  description: z
    .string()
    .trim()
    .min(1, messages.check.required)
    .max(1000, messages.reportProblem.tooLong),
})

export function ReportProblem({ trigger }: { trigger: ReactNode }) {
  return (
    <Sheet name="report-problem" title={messages.reportProblem.title} trigger={trigger}>
      {(close) => <ReportForm onSent={close} />}
    </Sheet>
  )
}

function ReportForm({ onSent }: { onSent: () => void }) {
  const client = useClient()
  const { brand } = useCurrentStaff()
  const id = useId()
  const form = useForm({
    resolver: zodResolver(reportRules),
    defaultValues: { description: '' },
  })
  const report = useMutation({
    mutationFn: async ({ description }: { description: string }) => {
      const errorId = await sendErrorsNow()
      const { error } = await client.rpc('report_problem', {
        brand_id: brand.id,
        description,
        screen: readLastScreen(),
        ...(errorId ? { error_log_id: errorId } : {}),
      })
      if (error) throw error
    },
    onSuccess: () => {
      toast(messages.reportProblem.sent)
      onSent()
    },
  })
  const problem = form.formState.errors.description?.message

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={form.handleSubmit((values) => report.mutate(values))}
    >
      <div className="flex flex-col gap-2">
        <label htmlFor={id} className="font-semibold">
          {messages.reportProblem.description}
        </label>
        <textarea
          id={id}
          rows={4}
          className={cn(controlClasses, 'h-auto resize-none py-3')}
          aria-invalid={!!problem}
          aria-describedby={`${id}-note`}
          {...form.register('description')}
        />
        <p
          id={`${id}-note`}
          className={problem ? 'text-destructive' : 'text-muted-foreground'}
        >
          {problem ?? messages.reportProblem.hint}
        </p>
      </div>
      <FormError error={report.error} />
      <Button type="submit" pending={report.isPending}>
        {messages.reportProblem.submit}
      </Button>
    </form>
  )
}
