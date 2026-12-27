import type { Topic } from '../topic'

export const sewingTopics = {
  makeCards: {
    title: 'Bikin kartu jahit',
    places: ['handToTailor', 'newSewingCards'],
    roles: ['sewing'],
    steps: [
      'Buka **Bikin kartu jahit**, tekan **Kartu banyak kode**.',
      'Pilih **Tingkat upah semua**: S mudah, M sedang, L susah.',
      'Isi **Isi satu ikat**, misal 12. Semua kode langsung terbagi.',
      'Ada kode yang beda? Ubah di barisnya.',
      'Tekan **Simpan**, lalu cetak kartunya.',
    ],
    questions: [
      ['Isi tiap ikatnya beda-beda?', 'Tekan kodenya, lalu tulis isinya. Misal 12,12,9.'],
      ['Sisa yang tidak genap?', 'Masuk ke kartu terakhir.'],
      [
        'Tingkat upahnya salah?',
        'Admin yang mengubahnya, di halaman kodenya, bagian **Upah**.',
      ],
      [
        'Penjahitnya kapan dicatat?',
        'Waktu setor. Tulis nama di kartunya seperti biasa.',
      ],
    ],
  },
  sewingCards: {
    title: 'Cari, cetak ulang, dan betulkan kartu',
    places: ['sewingCards'],
    roles: ['sewing'],
    steps: [
      'Buka **Kartu jahit**, cari nomor atau kodenya.',
      'Tekan kartunya.',
      'Hilang atau sobek? Tekan **Cetak kartu**.',
      'Jumlahnya salah? Tekan **Betulkan jumlah**.',
    ],
    questions: [
      [
        'Kartu mana yang lama belum kembali?',
        'Lihat kolom **Hari di penjahit**, atau tekan **Filter** lalu **Kelamaan di penjahit**. Batas harinya diisi admin di **Pengaturan brand**.',
      ],
      [
        'Mau lihat kartu yang ada rusaknya?',
        'Tekan **Filter**, pilih **Ada yang rusak**.',
      ],
      [
        'Kartunya tidak jadi dipakai?',
        'Tekan **Batalkan kartu**. Barangnya bisa dibuatkan kartu baru.',
      ],
      ['Salah scan setoran?', 'Buka kartunya, tekan **Batalkan setoran**.'],
    ],
  },
  handIns: {
    title: 'Terima setoran penjahit',
    places: ['receiveSewing'],
    steps: [
      'Buka **Terima setoran**.',
      'Tekan **Penjahit yang setor**, pilih orangnya.',
      'Scan semua kartunya. Bisa juga ketik 3 angka terakhir, lalu tekan **Masukkan**.',
      'Ada yang cacat? Tekan **Bagus** di kartu itu, lalu isi cacatnya.',
      'Tekan **Simpan** sekali saja.',
    ],
    questions: [
      [
        'Kameranya tidak jalan?',
        'Izinkan kamera di pengaturan HP, atau ketik nomor kartunya.',
      ],
      [
        'Belum sempat periksa?',
        'Pilih **Setor saja**. Nanti tekan tombol Periksa semua di bawah.',
      ],
      [
        'Setornya belum lengkap?',
        'Tekan **Lengkap** atau **Bagus** di kartu itu, lalu nyalakan **Belum selesai semua**.',
      ],
      [
        'Kartunya punya penjahit lain?',
        'Tidak masalah. Kartu itu tetap atas nama penjahitnya sendiri.',
      ],
      ['Upahnya langsung masuk?', 'Ya, masuk ke gajian Sabtu itu.'],
    ],
  },
  sewingFaults: {
    title: 'Catat jahitan yang cacat',
    places: [],
    roles: ['sewing'],
    steps: [
      'Di **Terima setoran**, tekan **Bagus** di kartunya.',
      'Pilih **Penyebab**, isi jumlahnya.',
      'Pilih **Diperbaiki penjahit** kalau masih bisa dibetulkan.',
      'Pilih **Rusak permanen** kalau tidak bisa.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Barangnya sudah selesai diperbaiki?',
        'Buka kartunya, tekan **Catat pemeriksaan**, lalu catat hasilnya.',
      ],
      [
        'Upah penjahitnya dipotong?',
        'Untuk yang rusak permanen karena salah jahit, owner yang memutuskan di **Potong upah**.',
      ],
      [
        'Penyebabnya tidak ada di pilihan?',
        'Minta admin menambahnya di **Alasan reject**.',
      ],
    ],
  },
} satisfies Record<string, Topic>
