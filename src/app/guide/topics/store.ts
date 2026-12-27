import type { Topic } from '../topic'

export const storeTopics = {
  sell: {
    title: 'Jual barang di kasir',
    places: ['sell'],
    steps: [
      'Tekan **Jual**.',
      'Cari kodenya, lalu tekan ukurannya. Satu tekan sama dengan 1 seri.',
      'Tekan **Keranjang**, lalu pilih **Cara bayar**: **Tunai**, **Transfer**, atau **QRIS**.',
      'Tunai: isi **Uang diterima**. Kembaliannya terhitung sendiri.',
      'Tekan **Bayar**. Struknya keluar. Lanjut? Tekan **Pembeli berikutnya**.',
    ],
    questions: [
      [
        'Barangnya tidak ada di layar?',
        'Kirimannya belum diterima di toko, atau harganya belum diisi.',
      ],
      ['Uangnya pas?', 'Tidak perlu diisi. Langsung tekan **Bayar**.'],
      ['Bayar sebagian tunai, sebagian transfer?', 'Belum bisa. Pilih satu cara bayar.'],
      [
        'Harus isi nama pembeli?',
        'Tidak wajib. Kalau diisi, belanjanya tercatat di **Pembeli**.',
      ],
    ],
  },
  sellPieces: {
    title: 'Jual satuan, ganti harga, dan diskon',
    places: ['sell'],
    steps: [
      'Tekan **Satuan** di kode itu.',
      'Pilih ukuran, lalu isi jumlah tiap warna.',
      'Harganya khusus? Ganti **Harga per pcs**.',
      'Tekan **Masukkan**.',
      'Mau beri potongan? Isi **Diskon**, dalam rupiah atau persen.',
    ],
    questions: [
      [
        'Diskonnya untuk satu barang saja?',
        'Ganti **Harga per pcs** barang itu. **Diskon** berlaku untuk semua belanjaan.',
      ],
      [
        'Serinya tidak lengkap?',
        'Tetap bisa dijual tanpa warna yang habis. Aplikasi memberi tahu warnanya.',
      ],
      ['Salah masuk keranjang?', 'Tekan barangnya, lalu **Hapus**.'],
    ],
  },
  sales: {
    title: 'Cari struk, cetak lagi, atau batalkan',
    places: ['sales'],
    steps: [
      'Buka **Penjualan**, cari nomor struk atau pembelinya.',
      'Tekan penjualannya.',
      'Tekan **Cetak lagi** untuk struknya.',
      'Salah jual? Tekan **Batalkan penjualan**.',
    ],
    questions: [
      [
        'Dibatalkan, barang dan uangnya bagaimana?',
        'Barang kembali ke stok toko, uang keluar lagi dari catatan kas. Kembalikan uang pembelinya.',
      ],
      ['Tombol batal tidak ada?', 'Sudah lewat 15 menit. Minta owner atau admin.'],
      [
        'Batalkan atau retur?',
        'Batalkan kalau salah catat. Retur kalau pembeli mengembalikan barang.',
      ],
    ],
  },
  returns: {
    title: 'Pembeli mengembalikan barang',
    places: ['returns'],
    roles: ['cashier'],
    steps: [
      'Cari struknya di **Penjualan**, lalu tekan.',
      'Tekan **Retur barang**.',
      'Isi jumlah yang kembali, atau tekan **Semuanya kembali**.',
      'Pilih **Uang kembali lewat** apa.',
      'Tekan **Simpan**, lalu kembalikan uangnya.',
    ],
    questions: [
      ['Mau tukar barang?', 'Catat returnya dulu, lalu tekan **Jual penggantinya**.'],
      ['Struknya hilang?', 'Cari pakai nama pembeli, tanggal, atau kode barangnya.'],
      [
        'Uang kembalinya berapa?',
        'Terhitung sendiri dari yang dibayar pembeli, diskon ikut dihitung.',
      ],
    ],
  },
  closeDrawer: {
    title: 'Tutup kas di akhir hari',
    places: ['closeDrawer', 'cashClosings'],
    roles: ['cashier'],
    steps: [
      'Hitung semua uang tunai di laci.',
      'Tekan **Tutup kas**, isi **Uang di laci sekarang**.',
      'Tekan **Simpan**. Selisihnya langsung terlihat.',
      'Ada selisih? Tulis penyebabnya.',
    ],
    questions: [
      [
        'Uang transfer dan QRIS ikut dihitung?',
        'Tidak. Yang dihitung cuma uang di laci.',
      ],
      [
        'Salah hitung?',
        'Buka **Riwayat tutup kas**, tekan yang tadi, lalu **Batalkan tutup kas**. Hitung ulang.',
      ],
      ['Lacinya kosong?', 'Isi 0.'],
      ['Selisihnya siapa yang cek?', 'Owner. Setelah jelas, ditandai **Sudah dicek**.'],
    ],
  },
} satisfies Record<string, Topic>
