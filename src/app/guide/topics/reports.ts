import type { Topic } from '../topic'

export const reportTopics = {
  reports: {
    title: 'Baca laporan',
    places: [
      'salesReport',
      'stockReport',
      'productionReport',
      'wagesReport',
      'cashReport',
      'rejectsReport',
    ],
    roles: ['finance'],
    steps: [
      'Buka **Menu**, pilih laporannya. Misal **Laporan penjualan**.',
      'Pilih **Waktu**, misal **Bulan ini**.',
      'Pilih **Dihitung per**, misal hari, toko, atau kode.',
      'Tekan barisnya untuk melihat isinya.',
      'Tekan **Unduh** untuk membukanya di Excel.',
    ],
    questions: [
      ['Barang sedang di tahap mana?', 'Buka **Laporan produksi**.'],
      [
        'Berapa bonus, lembur, dan denda bulan ini?',
        'Buka **Laporan upah**, hitung per **Bonus dan denda**.',
      ],
      [
        'Penjahit mana yang banyak rusaknya?',
        'Buka **Laporan reject**, hitung per **Penjahit**.',
      ],
      [
        'Angkanya beda dengan catatanku?',
        'Cek tanggal dan toko yang dipilih. Transaksi yang dibatalkan tidak dihitung.',
      ],
    ],
  },
  profit: {
    title: 'Lihat laba dan modal',
    places: ['profitReport', 'materialsReport'],
    steps: [
      'Buka **Laporan laba**, pilih waktunya.',
      'Lihat **Laba kotor**: penjualan dikurangi HPP.',
      'Lihat **Laba bersih**: laba kotor dikurangi biaya usaha.',
      'Untuk kain dan alat yang terpakai, buka **Laporan bahan dan alat**.',
    ],
    questions: [
      [
        'Labanya kelihatan terlalu besar?',
        'Mungkin ada kode yang HPP-nya **Belum lengkap**. Lengkapi lewat **Isi HPP**. Cek juga biaya yang belum dicatat.',
      ],
      ['Tidak bisa dibuka?', 'Butuh izin **Lihat HPP dan modal bahan** dari owner.'],
    ],
  },
  dailySummary: {
    title: 'Baca ringkasan harian',
    places: ['dailyReport', 'dailySummary'],
    roles: ['finance'],
    steps: [
      'Ringkasan masuk sendiri ke lonceng tiap hari.',
      'Tekan untuk melihat penjualan, produksi, dan uang hari itu.',
      'Pindah hari dengan tombol panah di atas.',
    ],
    questions: [
      [
        'Jam berapa dikirim?',
        'Jam 20.00. Admin atau owner bisa menggantinya di **Atur ringkasan**.',
      ],
      ['Tidak masuk ke HP?', 'Nyalakan notifikasinya di HP itu dulu.'],
    ],
  },
} satisfies Record<string, Topic>
