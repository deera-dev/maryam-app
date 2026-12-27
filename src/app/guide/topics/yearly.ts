import type { Topic } from '../topic'

export const yearlyTopics = {
  yearClosing: {
    title: 'Tutup buku akhir tahun',
    places: ['yearClosing'],
    steps: [
      'Buka **Pengaturan**, lalu **Tutup buku**.',
      'Cek **WO belum dipotong**. Kodenya tetap yang lama.',
      'Tekan **Tutup buku**, lalu tekan sekali lagi. Potongan berikutnya mulai lagi dari 001.',
    ],
    questions: [
      ['Kode lama hilang?', 'Tidak. Stok, harga, dan laporannya tetap.'],
      ['Ada dua kode W-001-WLF, yang mana?', 'Lihat tahunnya, misal W-001-WLF (26).'],
      ['Terlanjur ditutup?', 'Tekan **Buka lagi**. Bisa selama belum ada kode baru.'],
      ['Kapan ditekan?', 'Setahun sekali, kapan pun kamu siap. Tidak ada pengingatnya.'],
      ['Siapa yang bisa?', 'Cuma owner.'],
    ],
  },
  payKinds: {
    title: 'Atur jenis bonus dan potongan',
    places: ['additionKinds', 'deductionKinds'],
    steps: [
      'Buka **Pengaturan**, lalu **Jenis tambahan** atau **Jenis potongan**.',
      'Tekan **Tambah jenis tambahan**, isi namanya, misal Uang makan.',
      'Tekan **Simpan**. Langsung muncul di pilihan waktu mencatat bonus.',
    ],
    questions: [
      ['Dipakai di mana?', 'Di bonus dan denda pekerja, juga staf bulanan.'],
      [
        'Jenisnya tidak dipakai lagi?',
        'Buka jenisnya, tekan **Arsipkan**. Catatan lamanya tetap.',
      ],
    ],
  },
} satisfies Record<string, Topic>
