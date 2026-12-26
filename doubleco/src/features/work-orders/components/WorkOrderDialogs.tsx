import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { toast } from 'sonner'
import { useCancelWorkOrder } from '@/features/work-orders/api/mutations'
import type { WorkOrder } from '@/features/work-orders/api/schema'
import { useWorkOrdersUiStore } from '@/features/work-orders/store'
import { Button } from '@/shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/shared/components/ui/dialog'
import { Label } from '@/shared/components/ui/label'
import { Textarea } from '@/shared/components/ui/textarea'
import { describeError } from '@/shared/lib/error-messages'

function CancelDialog({ workOrder }: { workOrder: WorkOrder }) {
  const navigate = useNavigate()
  const closeDialog = useWorkOrdersUiStore((state) => state.closeDialog)
  const cancelWorkOrder = useCancelWorkOrder()
  const [reason, setReason] = useState('')

  const submit = () =>
    cancelWorkOrder.mutate(
      { id: workOrder.id, reason: reason.trim() },
      {
        onSuccess: () => {
          toast.success(`${workOrder.number} dibatalkan`)
          closeDialog()
          navigate({ to: '/work-order' })
        },
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && closeDialog()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Batalkan {workOrder.number}?</DialogTitle>
          <DialogDescription>
            WO yang dibatalkan tetap tersimpan di daftar "Batal". Hanya bisa jika belum
            ada kartu jahit yang berjalan.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="cancel-reason">Alasan</Label>
          <Textarea
            id="cancel-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Mis. bahan belum datang"
          />
          {cancelWorkOrder.error && (
            <p role="alert" className="text-destructive text-sm">
              {describeError(cancelWorkOrder.error)}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" size="lg" onClick={closeDialog}>
            Kembali
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="lg"
            onClick={submit}
            disabled={cancelWorkOrder.isPending || reason.trim() === ''}
          >
            {cancelWorkOrder.isPending ? 'Memproses…' : 'Batalkan WO'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function WorkOrderDialogs({ workOrder }: { workOrder: WorkOrder }) {
  const dialog = useWorkOrdersUiStore((state) => state.dialog)
  if (dialog === 'cancel') return <CancelDialog workOrder={workOrder} />
  return null
}
