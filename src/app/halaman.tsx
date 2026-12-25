import { type ErrorComponentProps, Link } from '@tanstack/react-router'
import { PesanLayar } from '@/shared/pesan-layar'
import { teks } from '@/shared/teks'
import { Button } from '@/shared/ui/button'

export function Beranda() {
  return <PesanLayar judul={teks.beranda.judul} isi={teks.beranda.kosong} />
}

export function TidakAda() {
  return (
    <PesanLayar judul={teks.tidakAda.judul}>
      <Button asChild>
        <Link to="/">{teks.tidakAda.keBeranda}</Link>
      </Button>
    </PesanLayar>
  )
}

export function AdaMasalah({ reset }: Pick<ErrorComponentProps, 'reset'>) {
  return (
    <PesanLayar judul={teks.masalah.umum}>
      <Button onClick={reset}>{teks.masalah.cobaLagi}</Button>
    </PesanLayar>
  )
}
