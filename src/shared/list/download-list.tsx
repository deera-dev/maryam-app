import { useMutation } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { describeError } from '@/shared/error-messages'
import { today } from '@/shared/format'
import { messages } from '@/shared/messages'
import { downloadCsv } from '@/shared/print/csv'
import { Button } from '@/shared/ui/button'
import type { ListFile } from './list-file'

type DownloadListProps<Row> = { file: ListFile<Row>; loadRows: () => Promise<Row[]> }

export function DownloadList<Row>({ file, loadRows }: DownloadListProps<Row>) {
  const download = useMutation({
    mutationFn: async () => file.toRows(await loadRows()),
    onSuccess: (rows) => downloadCsv(`${file.name}-${today()}.csv`, rows),
    onError: (error) => toast(describeError(error)),
  })
  return (
    <Button
      variant="outline"
      size="sm"
      pending={download.isPending}
      onClick={() => download.mutate()}
    >
      {download.isPending ? null : <Download aria-hidden className="size-5" />}
      {messages.list.download}
    </Button>
  )
}
