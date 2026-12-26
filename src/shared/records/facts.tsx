type Fact = { label: string; value: string | null | undefined }

export function Facts({ facts }: { facts: Fact[] }) {
  return (
    <dl className="panel px-4">
      {facts
        .filter(({ value }) => value)
        .map(({ label, value }) => (
          <div
            key={label}
            className="flex flex-wrap items-baseline justify-between gap-x-4 border-b py-3 last:border-b-0"
          >
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="min-w-0 break-words font-bold">{value}</dd>
          </div>
        ))}
    </dl>
  )
}
