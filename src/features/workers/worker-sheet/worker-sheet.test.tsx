import { screen, waitFor } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fakeMasters } from '../../../../tests/fake-masters'
import { openApp } from '../../../../tests/fake-supabase'

const sari = {
  id: 'sari',
  code: '29',
  name: 'Sari',
  cutting: false,
  sewing: true,
  finishing: false,
  samples: false,
  provider: null as string | null,
  account_number: null as string | null,
  has_old_advance: true,
}

function open(isOwner: boolean) {
  const server = fakeMasters('workers', [], {
    is_owner: isOwner,
    roles: isOwner ? [] : ['sewing'],
  })
  server.state.answers['POST /rest/v1/rpc/get_worker_sheet'] = () => [
    [
      sari,
      {
        ...sari,
        id: 'dodi',
        code: '30',
        name: 'Dodi',
        provider: 'BCA',
        account_number: '1234567',
      },
    ],
  ]
  server.state.answers['POST /rest/v1/rpc/save_worker_sheet'] = () => [null, 204]
  return { server, user: openApp('/workers') }
}

it('adds new workers and completes known ones in one save', async () => {
  const { server, user } = open(true)
  await user.click(await screen.findByRole('link', { name: 'Isi banyak pekerja' }))
  await user.click(await screen.findByLabelText('Kode, baris 1'))
  await user.paste(
    [
      'Kode\tNama\tPekerjaan\tBank\tNo rekening\tAN\tKasbon',
      '29\tSari\tJahit\tDANA\t0812 0000 01\t\t50.000',
      '31\tSari\tfinishing\tBCA\t123\t\t25.000',
      '30\tBudi\tFinishing\t\t\t\t',
    ].join('\n'),
  )
  expect(screen.getByText('Sisa kasbon lamanya sudah pernah dicatat.')).toBeVisible()
  expect(screen.getByText('Pekerja baru. Sari sudah ada dengan kode 29.')).toBeVisible()
  expect(screen.getByText('Tulis nomor rekening yang lengkap.')).toBeVisible()
  expect(screen.getByText(/^Kode ini punya Dodi/)).toBeVisible()
  expect(screen.getByText('Pekerjaan Dodi diubah di halaman orangnya.')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Hapus baris 3' }))
  await user.clear(screen.getByLabelText('Sisa kasbon lama, baris 1'))
  await user.clear(screen.getByLabelText('Nomor rekening, baris 2'))
  await user.type(screen.getByLabelText('Nomor rekening, baris 2'), '123-456-7')
  expect(screen.getByText('2 pekerja diisi')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Simpan' }))
  await waitFor(() =>
    expect(server.lastBody('save_worker_sheet')).toMatchObject({
      workers: [
        {
          worker_id: 'sari',
          account_kind: 'e_wallet',
          provider: 'DANA',
          account_number: '0812000001',
          account_holder: 'Sari',
        },
        {
          code: '31',
          name: 'Sari',
          work_kind: 'finishing',
          account_kind: 'bank',
          account_number: '1234567',
          old_advance: 25_000,
        },
      ],
    }),
  )
  await waitFor(() => expect(user.history.location.pathname).toBe('/workers'))
})

it('lists who has no account yet, without old advances for sewing staff', async () => {
  const { user } = open(false)
  await user.click(await screen.findByRole('link', { name: 'Isi banyak pekerja' }))
  await user.click(
    await screen.findByRole('button', { name: 'Tambah 1 pekerja tanpa rekening' }),
  )
  expect(screen.getByLabelText('Kode, baris 1')).toHaveValue('29')
  expect(screen.queryByLabelText('Sisa kasbon lama, baris 1')).not.toBeInTheDocument()
})

it('keeps saying what is wrong while the wrong cell has the focus', async () => {
  const { user } = open(true)
  await user.click(await screen.findByRole('link', { name: 'Isi banyak pekerja' }))
  await user.click(await screen.findByLabelText('Kode, baris 1'))
  await user.paste('Kode\tNama\tPekerjaan\n31\tTono\tFinising')
  await user.click(screen.getByRole('button', { name: 'Simpan' }))

  const wrong = screen.getByLabelText('Pekerjaan, baris 1')
  await waitFor(() => expect(wrong).toHaveFocus())
  expect(screen.getByText('Belum ada di daftar. Cek ejaannya.')).toBeVisible()
  expect(wrong).toHaveAccessibleDescription('Belum ada di daftar. Cek ejaannya.')
  const summary = screen.getByRole('alert')
  expect(summary).toHaveTextContent('1 baris perlu dibetulkan.')
  expect(
    summary.compareDocumentPosition(screen.getByRole('table')) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()

  await user.clear(wrong)
  await user.type(wrong, 'Fin')
  expect(screen.queryByText('Belum ada di daftar. Cek ejaannya.')).not.toBeInTheDocument()
  await user.click(await screen.findByRole('option', { name: 'Finishing' }))
  expect(wrong).toBeValid()
})
