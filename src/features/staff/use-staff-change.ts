import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { type AppClient, useClient } from '@/lib/supabase'
import { describeError } from '@/shared/error-messages'

const changedByOthers = 'SF002'

type StaffChange<Input, Output> = {
  change: (client: AppClient, input: Input) => Promise<Output>
  onDone?: (output: Output, input: Input) => unknown
  onRefused?: (error: { code?: string }) => unknown
}

export function useStaffChange<Input = void, Output = unknown>({
  change,
  onDone,
  onRefused,
}: StaffChange<Input, Output>) {
  const client = useClient()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Input) => change(client, input),
    gcTime: 0,
    onSuccess: (output, input) => onDone?.(output, input),
    onError: (error: { code?: string }) => {
      if (error.code === changedByOthers) announce(describeError(error))
      onRefused?.(error)
    },
    onSettled: () =>
      Promise.all(
        ['staff', 'history', 'waiting-work'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  })
}

export function announce(text: string, undo?: { label: string; onUndo: () => unknown }) {
  toast(text, {
    id: 'staff-change',
    action: undo ? { label: undo.label, onClick: undo.onUndo } : null,
  })
}
