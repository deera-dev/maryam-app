import { MaryamMark } from '@/shared/brand/maryam-mark'
import { useCurrentStaff } from '@/shared/current-staff'

export function PrintHeading({ title, detail }: { title: string; detail?: string }) {
  const { brand } = useCurrentStaff()
  return (
    <header className="flex items-center justify-between gap-[4mm] border-current border-b-[0.4mm] pb-[2mm]">
      <span className="flex min-w-0 items-center gap-[2mm] font-bold text-[4.5mm]">
        <MaryamMark className="h-[7mm] w-auto" />
        <span className="truncate">{brand.name}</span>
      </span>
      <span className="flex min-w-0 flex-col text-right">
        <span className="font-bold text-[4.2mm] leading-tight">{title}</span>
        {detail ? <span className="text-[3mm]">{detail}</span> : null}
      </span>
    </header>
  )
}
