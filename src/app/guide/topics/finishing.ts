import type { Topic } from '../topic'

export const finishingTopics = {
  finishingWork: {
    title: 'Catat pekerjaan finishing',
    places: ['recordFinishingWork', 'finishing'],
    steps: [
      'Tekan **Catat pekerjaan**, pilih **Kode model**.',
      'Dikerjakan satu orang? Pilih di **Semua dikerjakan oleh**.',
      'Kalau tidak, pilih orangnya di tiap pekerjaan.',
      'Cek jumlah pcs-nya. Sudah terisi sisanya, ubah kalau beda.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Kodenya tidak ada?',
        'Barangnya belum lolos periksa di bagian jahit. Begitu lolos, masuk sendiri ke finishing.',
      ],
      [
        'Satu pekerjaan dikerjakan dua orang?',
        'Tekan **Bagi ke orang lain**, lalu isi jumlah masing-masing.',
      ],
      ['"Upahnya belum diisi"?', 'Minta admin mengisinya di **Upah finishing**.'],
      [
        'Nama orangnya tidak ada?',
        'Minta bagian jahit atau admin menambahnya di **Pekerja**, lalu centang **Finishing**.',
      ],
    ],
  },
  finishingDefects: {
    title: 'Catat barang rusak di finishing',
    places: ['finishingDefects', 'newFinishingDefect'],
    roles: ['finishing'],
    steps: [
      'Buka **Barang rusak**, tekan **Catat barang rusak**.',
      'Pilih kode, warna dan ukuran, lalu penyebabnya.',
      'Pilih **Bisa diperbaiki** atau **Rusak permanen**.',
      'Bisa diperbaiki? Pilih **Kartu jahit** penjahitnya.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Barangnya sudah kembali dari penjahit?',
        'Buka **Barang rusak**, tekan **Sudah kembali**.',
      ],
      ['Tidak tahu kartunya yang mana?', 'Untuk rusak permanen, pilih **Tidak tahu**.'],
      ['Salah catat?', 'Tekan **Batalkan** di barisnya.'],
    ],
  },
  handOver: {
    title: 'Serahkan barang ke gudang',
    places: ['handOverGoods', 'finishingBatches'],
    roles: ['finishing'],
    steps: [
      'Tekan **Serahkan ke gudang**.',
      'Cek **Tempat tujuan**.',
      'Pilih kodenya. Bisa beberapa sekaligus.',
      'Tekan **Isi semua yang ada**, atau isi jumlahnya sendiri.',
      'Tekan **Simpan**. Gudang yang menghitung dan menerima.',
    ],
    questions: [
      [
        'Gudang menghitung kurang?',
        'Yang kurang tercatat lagi di finishing. Cari, lalu serahkan lagi.',
      ],
      [
        'Harus tunggu semua pekerjaan selesai?',
        'Tidak. Yang sudah siap boleh diserahkan dulu.',
      ],
      ['Terlanjur salah serah?', 'Buka serahannya, tekan **Batalkan serahan**.'],
    ],
  },
  finishingWages: {
    title: 'Cek hasil kerja dan upah finishing',
    places: ['finishingWork', 'finishingWorkers'],
    roles: ['finishing', 'sewing', 'finance'],
    steps: [
      'Buka **Finishing**, lalu **Upah berjalan**.',
      'Tekan nama orangnya untuk melihat hasil kerjanya.',
      'Semua catatan ada di **Hasil kerja**.',
    ],
    questions: [
      ['Kapan dibayar?', 'Ikut gajian Sabtu, di nota yang sama dengan upah jahit.'],
      [
        'Ada yang salah catat?',
        'Buka **Hasil kerja**, tekan **Batalkan** di barisnya, lalu catat lagi.',
      ],
      [
        'Tidak bisa dibatalkan?',
        'Upahnya sudah masuk nota. Minta yang mengurus gajian membukanya dulu.',
      ],
    ],
  },
} satisfies Record<string, Topic>
