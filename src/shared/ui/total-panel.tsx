type TotalPanelProps = { label: string; total: string }

export function TotalPanel({ label, total }: TotalPanelProps) {
  return (
    <span className="satin flex w-full flex-col gap-0.5 rounded-card bg-satin px-6 py-5 shadow-raised">
      <span className="font-semibold">{label}</span>{' '}
      <span className="break-words font-bold title text-3xl">{total}</span>
    </span>
  )
}
