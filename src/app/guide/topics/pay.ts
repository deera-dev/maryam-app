import type { Topic } from '../topic'

export const payTopics = {
  payWages: {
    title: 'Bayar upah hari Sabtu',
    places: ['payWages'],
    steps: [
      'Buka **Bayar upah**. Upahnya sudah terhitung sendiri.',
      'Tekan **Potong kasbon**, isi potongan tiap orang.',
      'Cek jumlahnya, lalu tekan **Kunci upah minggu ini**.',
      'Transfer atau bayar uangnya di luar aplikasi.',
      'Tekan **Tandai sudah dibayar**.',
    ],
    questions: [
      ['Apa artinya dikunci?', 'Angkanya tetap. Setoran baru masuk minggu berikutnya.'],
      [
        'Ada kartu yang harusnya dibayar minggu depan?',
        'Tekan **Pindah minggu upah**, centang kartunya, pilih Sabtunya.',
      ],
      [
        'Ada yang minta dibayar duluan?',
        'Buka orangnya, tekan **Kunci upahnya sekarang**.',
      ],
      ['Sudah dikunci tapi salah?', 'Buka notanya, batalkan, betulkan, lalu kunci lagi.'],
      [
        'Potongan kasbon lebih besar dari upah?',
        'Bisa. Lebihnya disetor pekerja ke kas.',
      ],
    ],
  },
  payPrints: {
    title: 'Cetak nota upah dan daftar transfer',
    places: ['payWages', 'workerBooks'],
    steps: [
      'Buka **Bayar upah**, pilih minggunya.',
      'Tekan **Nota upah**. Satu lembar A4 isi 4 nota.',
      'Tekan **Rekap setoran** untuk rincian per kartu.',
      'Tekan **Unduh daftar transfer** untuk nomor rekeningnya.',
    ],
    questions: [
      ['Notanya belum ada?', 'Kunci upahnya dulu.'],
      [
        'Mau lihat upah satu orang beberapa minggu?',
        'Cetak **Buku pekerja**, pilih orang dan tanggalnya.',
      ],
    ],
  },
  workers: {
    title: 'Tambah pekerja dan rekeningnya',
    places: ['workers', 'newWorker'],
    roles: ['sewing'],
    steps: [
      'Buka **Pekerja**, tekan **Tambah pekerja**.',
      'Isi **Kode** yang ditulis di kartu, misal 29.',
      'Isi nama, **Pekerjaan**, dan rekeningnya.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['Satu orang jahit dan finishing?', 'Pilih dua-duanya di **Pekerjaan**.'],
      [
        'Tukang potong ditambah di sini?',
        'Tidak. Admin menambahnya di **Tukang potong**.',
      ],
      [
        'Orangnya sudah berhenti?',
        'Buka orangnya, tekan **Arsipkan**. Riwayatnya tetap ada.',
      ],
    ],
  },
  manyWorkers: {
    title: 'Isi banyak pekerja sekaligus',
    places: ['workerSheet'],
    steps: [
      'Buka **Pekerja**, tekan **Isi banyak pekerja**.',
      'Isi kode dan namanya, atau tekan **Tempel dari Excel**.',
      'Lengkapi bank, nomor rekening, dan atas namanya.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['Pekerjanya sudah ada?', 'Ketik kodenya saja, lalu isi yang kurang.'],
      [
        'Kasbon dari buku lama?',
        'Isi di **Sisa kasbon lama**. Hanya owner yang melihat kolom itu.',
      ],
    ],
  },
  cashAdvances: {
    title: 'Catat kasbon pekerja',
    places: ['cashAdvances', 'newCashAdvance'],
    roles: ['sewing'],
    steps: [
      'Buka **Kasbon**, tekan **Catat kasbon**.',
      'Pilih pekerjanya, isi jumlahnya.',
      'Pilih uangnya dikasih kapan: **Ikut upah Sabtu** atau **Sekarang**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Potongnya bagaimana?',
        'Waktu gajian Sabtu, lewat **Potong kasbon** di **Bayar upah**.',
      ],
      [
        'Siapa yang masih punya kasbon?',
        'Buka **Pekerja**, tekan **Filter**, pilih **Ada kasbon**.',
      ],
      ['Pekerja bayar tunai?', 'Catat sebagai **Pelunasan**.'],
      ['Punya kasbon lama sebelum aplikasi ini?', 'Catat sebagai **Sisa kasbon lama**.'],
      [
        'Mau lihat riwayatnya?',
        'Tekan orangnya di **Kasbon**. Tekan **Cetak buku** untuk mencetaknya.',
      ],
    ],
  },
  payAdjustments: {
    title: 'Bonus dan denda pekerja',
    places: ['payAdjustments', 'newPayAdjustment'],
    roles: ['sewing', 'finance'],
    steps: [
      'Buka **Bonus dan denda**, tekan **Catat bonus atau denda**.',
      'Pilih pekerjanya, **Tambahan** atau **Potongan**, lalu jenisnya.',
      'Isi jumlah dan **Alasan**.',
      'Tekan **Simpan**. Masuk ke upah Sabtu berikutnya.',
    ],
    questions: [
      [
        'Salah catat?',
        'Buka catatannya, tekan **Batalkan**. Bisa selama belum masuk nota.',
      ],
      ['THR dicatat di mana?', 'Di sini juga, sebagai **Tambahan**.'],
      [
        'Jenisnya tidak ada di pilihan?',
        'Minta admin atau owner menambahnya di **Pengaturan**, **Jenis tambahan** atau **Jenis potongan**.',
      ],
    ],
  },
  deductions: {
    title: 'Potong upah karena barang rusak',
    places: ['deductions'],
    steps: [
      'Buka **Potong upah**. Usulannya terisi sendiri dari jahitan yang rusak permanen.',
      'Baca kode, jumlah, dan penyebabnya.',
      'Owner tekan **Potong upah** atau **Jangan dipotong**.',
    ],
    questions: [
      ['Siapa yang memutuskan?', 'Cuma owner. Yang lain bisa melihat.'],
      ['Kapan dipotongnya?', 'Di gajian Sabtu berikutnya.'],
    ],
  },
  salaries: {
    title: 'Bayar gaji staf bulanan',
    places: ['salaries'],
    steps: [
      'Buka **Gaji staf**, pilih bulannya.',
      'Belum diatur? Tekan orangnya, lalu **Atur gaji**.',
      'Tekan **Bayar gaji**, centang yang dibayar.',
      'Pilih akun kasnya, lalu tekan **Simpan**.',
      'Tekan **Cetak semua slip** kalau perlu.',
    ],
    questions: [
      [
        'Uangnya terkirim dari aplikasi?',
        'Tidak. Transfer dulu di luar, lalu catat di sini.',
      ],
      [
        'Gajinya naik?',
        'Tekan **Atur gaji**, isi yang baru, pilih **Berlaku mulai**. Yang sudah dibayar tidak berubah.',
      ],
      ['Gajiku sendiri?', 'Tidak bisa diubah atau dibayar sendiri. Minta owner.'],
      ['Halamannya tidak bisa dibuka?', 'Butuh izin **Lihat gaji** dari owner.'],
    ],
  },
  staffAdvances: {
    title: 'Kasbon, bonus, dan denda staf',
    places: [
      'staffAdvances',
      'salaryAdjustments',
      'newStaffAdvance',
      'newSalaryAdjustment',
    ],
    steps: [
      'Kasbon: buka **Kasbon staf**, tekan **Catat kasbon staf**.',
      'Bonus atau denda: buka **Bonus dan denda staf**, tekan **Catat bonus atau denda staf**.',
      'Pilih orangnya dan jenisnya, isi jumlahnya, lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Kapan dipotong dari gaji?',
        'Waktu **Bayar gaji**. Jumlah potongannya bisa diatur per orang.',
      ],
      [
        'Ini untuk penjahit juga?',
        'Bukan. Penjahit dicatat di **Kasbon** dan **Bonus dan denda**.',
      ],
    ],
  },
} satisfies Record<string, Topic>
