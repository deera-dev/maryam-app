import type { Topic } from '../topic'

export const moneyTopics = {
  recordCash: {
    title: 'Catat uang masuk dan keluar',
    places: ['recordCash', 'cash'],
    steps: [
      'Tekan **Catat uang**.',
      'Pilih **Uang keluar** atau **Uang masuk**.',
      'Isi jumlahnya, pilih akun kas dan kategorinya.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Apa saja yang perlu dicatat?',
        'Yang tidak punya halaman sendiri, misal listrik, sewa, dan bensin.',
      ],
      [
        'Penjualan, belanja bahan, dan upah dicatat juga?',
        'Jangan. Itu masuk sendiri. Kalau dicatat lagi jadi dobel.',
      ],
      [
        'Salah catat?',
        'Buka catatannya di **Uang masuk keluar**, lalu tekan **Batalkan**.',
      ],
      [
        'Owner ambil uang?',
        'Catat sebagai uang keluar, kategori Diambil owner. Tidak dihitung biaya.',
      ],
    ],
  },
  openingBalance: {
    title: 'Isi saldo awal tiap akun',
    places: ['openingBalance'],
    steps: [
      'Hitung uang di laci dan cek saldo rekening.',
      'Buka **Isi saldo awal** lewat **Cari**.',
      'Isi uang tiap akun, lalu tekan **Simpan**.',
    ],
    questions: [
      ['Berapa kali diisi?', 'Sekali saja per akun, waktu mulai memakai aplikasi.'],
      ['Akunnya belum ada?', 'Minta owner atau admin menambahnya di **Akun kas**.'],
      [
        'Salah isi?',
        'Buka catatannya di **Uang masuk keluar**, tekan **Batalkan**, lalu isi lagi.',
      ],
    ],
  },
  transfers: {
    title: 'Pindahkan uang antar akun',
    places: ['cashTransfers', 'newCashTransfer'],
    steps: [
      'Buka **Pindah dana**, tekan **Pindahkan dana**.',
      'Pilih **Dari akun** dan **Ke akun**.',
      'Isi jumlahnya. Ada biaya bank? Isi **Biaya admin**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['Setor uang laci ke bank dicatat di sini?', 'Ya. Dari laci, ke rekening bank.'],
      [
        'Dihitung biaya atau untung?',
        'Tidak. Cuma pindah tempat. Yang dihitung biaya cuma biaya adminnya.',
      ],
    ],
  },
  payDebt: {
    title: 'Bayar tempo supplier',
    places: ['payDebt', 'debts'],
    steps: [
      'Buka **Tempo supplier**. Yang paling mendesak ada di atas.',
      'Tekan **Bayar tempo**, pilih suppliernya.',
      'Centang nota yang dibayar, lalu isi **Jumlah dibayar**.',
      'Pilih akun kasnya, lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Uangnya cukup untuk sebagian?',
        'Isi yang dibayar saja. Nota yang jatuh tempo duluan dilunasi dulu.',
      ],
      [
        'Notanya masuk dari mana?',
        'Dari **Terima bahan** dan **Beli alat** yang dibayar **Tempo**.',
      ],
      ['Salah catat?', 'Buka pembayarannya, tekan **Batalkan pembayaran**.'],
    ],
  },
  openingDebts: {
    title: 'Catat utang supplier yang lama',
    places: ['openingDebts'],
    steps: [
      'Buka **Catat utang lama** lewat **Cari**.',
      'Isi supplier, nomor nota, **Jatuh tempo**, dan **Sisa utang**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['Isi total nota atau sisanya?', 'Sisanya saja, yang belum dibayar.'],
      ['Notanya tidak bernomor?', 'Kosongkan. Aplikasi memberi nomor sendiri.'],
      ['Datanya ada di Excel?', 'Tekan **Tempel dari Excel**.'],
      ['Salah ketik?', 'Buka utangnya, tekan **Betulkan utang lama**.'],
    ],
  },
  balances: {
    title: 'Lihat saldo dan arus uang',
    places: ['cashBalances'],
    steps: [
      'Buka **Saldo**.',
      'Pilih **Harian** atau **Bulanan**, lalu pilih periodenya.',
      'Lihat saldo tiap akun, dan uangnya dipakai untuk apa.',
    ],
    questions: [
      [
        'Saldonya beda dengan rekening?',
        'Cari yang belum dicatat, misal biaya bank atau belanja kecil.',
      ],
      ['Mau rinciannya?', 'Buka **Uang masuk keluar**, lalu saring akun dan tanggalnya.'],
    ],
  },
  categories: {
    title: 'Atur kategori uang',
    places: ['cashCategories', 'newCashCategory'],
    steps: [
      'Buka **Kategori uang**, tekan **Tambah kategori**.',
      'Isi namanya, pilih untuk uang keluar atau uang masuk.',
      'Termasuk biaya jalannya usaha? Nyalakan **Biaya usaha**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Kapan **Biaya usaha** dinyalakan?',
        'Untuk biaya toko dan kantor. Jangan untuk yang sudah masuk HPP, nanti dihitung dua kali.',
      ],
      [
        'Kategorinya tidak bisa diubah?',
        'Yang **Terisi sendiri** cuma bisa diganti namanya.',
      ],
    ],
  },
} satisfies Record<string, Topic>
