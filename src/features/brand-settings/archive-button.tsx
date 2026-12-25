import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { readErrorCode } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/shared/ui/form-error'
import { refreshMasters } from './refresh-masters'

type ArchiveButtonProps = {
  archived: boolean
  duplicateText: string
  change: (archived: boolean) => Promise<unknown>
}

export function ArchiveButton({ archived, duplicateText, change }: ArchiveButtonProps) {
  const queryClient = useQueryClient()
  const archive = useMutation({
    mutationFn: change,
    onSuccess: (_result, next) =>
      toast(next ? messages.settings.archived : messages.settings.restored, {
        action: {
          label: messages.draft.undo,
          onClick: () => archive.mutate(!next),
        },
      }),
    onSettled: () => refreshMasters(queryClient),
  })
  const isDuplicate = readErrorCode(archive.error) === '23505'

  return (
    <div className="flex flex-col items-start gap-3">
      {isDuplicate ? (
        <p role="alert" className="text-destructive">
          {duplicateText}
        </p>
      ) : (
        <FormError error={archive.error} />
      )}
      <Button
        variant="outline"
        pending={archive.isPending}
        onClick={() => archive.mutate(!archived)}
      >
        {archived ? messages.settings.restore : messages.settings.archive}
      </Button>
    </div>
  )
}
