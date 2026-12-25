type TotalPanelProps = { label: string; total: string }

export function TotalPanel({ label, total }: TotalPanelProps) {
  return (
    <span className="satin satin-small flex w-full flex-col gap-0.5 rounded-card bg-satin px-4.5 py-4 shadow-raised">
      <span className="font-semibold">{label}</span>{' '}
      <span className="break-words font-bold text-3xl leading-tight">{total}</span>
    </span>
  )
}
