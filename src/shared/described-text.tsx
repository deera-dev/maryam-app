export function DescribedText({ name, about }: { name: string; about: string }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="break-words font-bold text-lg leading-tight tracking-tight">
        {name}
      </span>
      <span
        aria-hidden
        className="break-words font-medium text-muted-foreground leading-snug"
      >
        {about}
      </span>
    </span>
  )
}
