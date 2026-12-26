import { useMutation } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { toast } from 'sonner'
import { describeError } from '@/shared/error-messages'
import { messages } from '@/shared/messages'
import { downloadFile } from '@/shared/print/download-file'
import { Button } from '@/shared/ui/button'
import { Sheet } from '@/shared/ui/sheet'
import type { ReportFile } from './report-file'

const texts = messages.report

type FileKind = 'xlsx' | 'pdf'
const writers: Record<FileKind, (file: ReportFile) => Promise<Blob>> = {
  xlsx: async (file) => (await import('./report-xlsx')).toXlsx(file),
  pdf: async (file) => (await import('./report-pdf')).toPdf(file),
}

type DownloadReportProps = { makeFile: () => Promise<ReportFile> }

export function DownloadReport({ makeFile }: DownloadReportProps) {
  const download = useMutation({
    mutationFn: async (kind: FileKind) => {
      const file = await makeFile()
      return { name: `${file.fileName}.${kind}`, content: await writers[kind](file) }
    },
    onSuccess: ({ name, content }) => downloadFile(name, content),
    onError: (error) => toast(describeError(error)),
  })

  return (
    <Sheet
      name="report-download"
      title={texts.download}
      trigger={
        <Button variant="outline" size="sm">
          <Download aria-hidden className="size-5" />
          {messages.list.download}
        </Button>
      }
    >
      {(close) =>
        (Object.keys(writers) as FileKind[]).map((kind) => (
          <Button
            key={kind}
            variant={kind === 'xlsx' ? 'default' : 'outline'}
            pending={download.isPending && download.variables === kind}
            disabled={download.isPending}
            onClick={() => download.mutate(kind, { onSuccess: close })}
          >
            {texts.fileKinds[kind]}
          </Button>
        ))
      }
    </Sheet>
  )
}
