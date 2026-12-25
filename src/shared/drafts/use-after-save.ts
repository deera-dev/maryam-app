import { useQueryClient } from '@tanstack/react-query'
import { type AnyRouter, useLocation, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import { messages } from '@/shared/messages'
import { refreshRecords } from '@/shared/records/refresh-records'

const longEnough = { toRead: 4000, toPress: 6000 }

function saySaved(startAgain?: () => void) {
  toast(messages.form.saved, {
    id: 'form-saved',
    duration: startAgain ? longEnough.toPress : longEnough.toRead,
    action: startAgain ? { label: messages.form.again, onClick: startAgain } : undefined,
  })
}

function goBack(router: AnyRouter) {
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

  return async function afterSave() {
    if (state.comesBack && router.history.canGoBack()) {
      await refreshRecords(queryClient)
      await goBack(router)
      saySaved()
      return
    }
    await onSaved()
    const hasLeft = router.state.location.pathname !== pathname
    saySaved(isNew && hasLeft ? () => router.history.push(pathname) : undefined)
  }
}
