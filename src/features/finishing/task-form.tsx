import { z } from 'zod'
import { useClient } from '@/lib/supabase'
import { useCurrentStaff } from '@/shared/current-staff'
import { DraftForm } from '@/shared/drafts/draft-form'
import { requiredText } from '@/shared/form-rules'
import { messages } from '@/shared/messages'
import { FormField } from '@/shared/ui/form-field'
import { getTask, saveTask } from './task-requests'

const texts = messages.finishingTask
const taskRules = z.object({ name: requiredText(60) })

type TaskFormProps = {
  taskId: string | null
  draftId?: string | undefined
  onSaved: () => unknown
}

export function TaskForm({ taskId, draftId, onSaved }: TaskFormProps) {
  const client = useClient()
  const { brand } = useCurrentStaff()

  return (
    <DraftForm
      target={{ brandId: brand.id, formName: 'finishing_task', recordId: taskId }}
      draftId={draftId}
      rules={taskRules}
      labels={{ name: texts.name }}
      duplicate={{ field: 'name', message: texts.duplicate }}
      load={async () => ({
        name: (taskId ? await getTask(client, taskId) : null)?.name ?? '',
      })}
      save={(values, draft) =>
        saveTask(
          client,
          { brand_id: brand.id, finishing_task_id: taskId ?? crypto.randomUUID() },
          values,
          draft,
        )
      }
      onSaved={onSaved}
    >
      {({ register, formState: { errors } }) => (
        <FormField
          label={texts.name}
          hint={texts.nameHint}
          autoComplete="off"
          error={errors.name?.message}
          {...register('name')}
        />
      )}
    </DraftForm>
  )
}
