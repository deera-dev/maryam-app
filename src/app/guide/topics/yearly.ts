import type { Topic } from '../topic'

export const yearlyTopics = {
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
