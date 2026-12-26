import { useQueryClient } from '@tanstack/react-query'
import { type AnyRouter, useLocation, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'

const longEnough = { toRead: 4000, toPress: 6000 }

function saySaved(description?: string, startAgain?: () => void) {
  toast(messages.form.saved, {
    id: 'form-saved',
    description,
    duration: startAgain ? longEnough.toPress : longEnough.toRead,
    action: startAgain ? { label: messages.form.again, onClick: startAgain } : undefined,
  })
}

export function goBack(router: AnyRouter) {
  return new Promise<void>((resolve) => {
    const stop = router.subscribe('onResolved', () => {
      stop()
      resolve()
    })
    router.history.back()
  })
}

type AfterSave = { isNew: boolean; onSaved: () => unknown }

export function useAfterSave({ isNew, onSaved }: AfterSave) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { pathname, state } = useLocation()

  return async function afterSave(description?: string) {
    if (state.comesBack && router.history.canGoBack()) {
      await refreshRecords(queryClient)
      await goBack(router)
      saySaved(description)
      return
    }
    await onSaved()
    const hasLeft = router.state.location.pathname !== pathname
    const startAgain = () => router.history.push(pathname)
    saySaved(description, isNew && hasLeft ? startAgain : undefined)
  }
}
