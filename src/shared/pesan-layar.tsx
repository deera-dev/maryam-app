import type { ReactNode } from 'react'

type PesanLayarProps = { judul: string; isi?: string; children?: ReactNode }

export function PesanLayar({ judul, isi, children }: PesanLayarProps) {
  return (
    <section className="flex flex-col items-start gap-4 py-10">
      <h1 className="font-semibold text-2xl">{judul}</h1>
      {isi ? <p className="text-muted-foreground">{isi}</p> : null}
      {children}
    </section>
  )
}
