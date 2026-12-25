import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { type AppClient, useClient } from '@/lib/supabase'
import { describeError } from '@/shared/error-messages'

const changedByOthers = 'SF002'

type StaffChange<Input> = {
  change: (client: AppClient, input: Input) => Promise<unknown>
  onDone?: (input: Input) => unknown
}

export function useStaffChange<Input = void>({ change, onDone }: StaffChange<Input>) {
  const client = useClient()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: Input) => change(client, input),
    onSuccess: (_result, input) => onDone?.(input),
    onError: (error: { code?: string }) => {
      if (error.code === changedByOthers) announce(describeError(error))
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
