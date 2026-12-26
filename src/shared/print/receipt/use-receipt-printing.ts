import { useMutation } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useClient } from '@/lib/supabase'
import { messages } from '@/shared/messages'
import { isDismissed } from '../bluetooth'
import type { ReceiptLine } from './receipt-lines'
import { receiptPrinter, sendReceipt } from './receipt-printer'

export function useReceiptPrinting() {
  const client = useClient()
  const sending = useMutation({
    mutationFn: (write: (columns: number) => ReceiptLine[]) => sendReceipt(client, write),
    onSuccess: () => toast(messages.receipt.sent),
  })
  return { ...sending, error: isDismissed(sending.error) ? null : sending.error }
}

export function useReceiptConnecting() {
  const connecting = useMutation({ mutationFn: () => receiptPrinter.choose() })
  return { ...connecting, error: isDismissed(connecting.error) ? null : connecting.error }
}
