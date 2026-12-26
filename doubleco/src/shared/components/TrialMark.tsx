export function TrialBanner() {
  return (
    <p
      role="note"
      className="sticky top-0 z-40 flex h-7 items-center justify-center bg-warning font-semibold text-background text-xs print:hidden"
    >
      UJI COBA · tidak masuk ke Doubleco yang asli
    </p>
  )
}

export function TrialPrintMark() {
  return (
    <span className="pointer-events-none absolute top-[0.6mm] left-1/2 z-10 -translate-x-1/2 whitespace-nowrap bg-print-paper px-[1mm] font-extrabold text-[2.4mm] text-print-ink leading-none tracking-widest">
      UJI COBA
    </span>
  )
}
