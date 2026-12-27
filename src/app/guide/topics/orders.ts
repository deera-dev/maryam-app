import type { Topic } from '../topic'

export const orderTopics = {
  newOrder: {
    title: 'Catat pesanan baru',
    places: ['newOrder'],
    steps: [
      'Tekan **Pesanan baru**, pilih **Reseller** atau **Online**.',
      'Pilih resellernya, atau isi nama dan nomor HP pembeli.',
      'Pilih barangnya, lalu isi jumlah serinya di **Jual per seri**.',
      'Isi **Potongan harga** dan **Ongkir** kalau ada.',
      'Sudah bayar? Isi pembayarannya. Lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Belinya tidak satu seri?',
        'Tekan **Tambah satuan**, lalu isi jumlah tiap warna.',
      ],
      ['Harganya khusus?', 'Tekan **Ubah harga**, lalu ganti **Harga per pcs**.'],
      ['Stoknya langsung berkurang?', 'Belum. Berkurang waktu pesanannya dikirim.'],
      ['Salah isi?', 'Selama masih **Baru**, buka pesanannya lalu ubah.'],
    ],
  },
  sendOrder: {
    title: 'Kemas dan kirim pesanan',
    places: ['orders'],
    roles: ['distribution'],
    steps: [
      'Buka **Pesanan**, tekan pesanannya.',
      'Siapkan barangnya, lalu tekan **Sudah dikemas**.',
      'Tekan **Kirim**. Isi kurir dan resi kalau ada.',
      'Tekan **Cetak surat jalan**.',
      'Sudah sampai? Tekan **Sudah diterima**.',
    ],
    questions: [
      ['Boleh langsung kirim tanpa dikemas?', 'Boleh.'],
      [
        'Muncul **Stoknya kurang**?',
        'Tambah dulu stok di gudang itu, atau ubah pesanannya.',
      ],
      [
        'Muncul **Lewat batas utang**?',
        'Minta owner atau admin menekan **Izinkan kirim**, atau catat pembayarannya dulu.',
      ],
      ['Resinya baru ada besok?', 'Buka pesanannya, isi di **Kurir dan resi**.'],
    ],
  },
  orderPayments: {
    title: 'Catat pembayaran pesanan',
    places: ['orders'],
    roles: ['distribution', 'finance'],
    steps: [
      'Buka **Pesanan**, tekan pesanannya.',
      'Tekan **Catat pembayaran**.',
      'Isi **Jumlah uang** dan pilih uangnya masuk ke mana.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['Baru bayar sebagian?', 'Isi yang masuk saja. Sisanya tetap **Belum dibayar**.'],
      [
        'Siapa saja yang belum bayar?',
        'Di **Pesanan**, tekan **Filter**, lalu pilih yang belum bayar.',
      ],
      ['Salah catat?', 'Buka pesanannya, tekan **Batalkan pembayaran**.'],
    ],
  },
  orderReturns: {
    title: 'Retur dari reseller atau pembeli online',
    places: ['orderReturns'],
    roles: ['distribution'],
    steps: [
      'Buka pesanannya, tekan **Retur barang**.',
      'Pilih barang yang kembali dan jumlahnya.',
      'Uangnya lebih? Pilih **Kembalikan sekarang** atau **Simpan dulu**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Tombol **Retur barang** tidak ada?',
        'Retur baru bisa setelah pesanannya dikirim.',
      ],
      ['Barangnya masuk stok lagi?', 'Ya, langsung masuk ke gudang yang mengirim.'],
      [
        'Apa itu **Simpan dulu**?',
        'Uangnya jadi **Lebih bayar**, bisa dipakai di pesanan reseller itu berikutnya.',
      ],
    ],
  },
  resellers: {
    title: 'Tambah dan lihat reseller',
    places: ['resellers', 'newReseller'],
    steps: [
      'Buka **Reseller**, tekan **Tambah reseller**.',
      'Isi nama, **Wilayah**, dan nomor HP, lalu tekan **Simpan**.',
      'Tekan resellernya untuk melihat pesanan dan yang belum dibayar.',
    ],
    questions: [
      [
        'Siapa yang mengatur batas utang?',
        'Owner atau admin, lewat **Atur batas utang**.',
      ],
      ['Satu nama ada di dua kota?', 'Boleh. Bedakan **Wilayah**-nya.'],
    ],
  },
  customers: {
    title: 'Lihat pembeli dan riwayat belanjanya',
    places: ['customers', 'newCustomer'],
    steps: [
      'Buka **Pembeli**, cari nama atau nomor HP-nya.',
      'Tekan orangnya untuk melihat semua belanjanya.',
      'Orangnya tercatat dua kali? Tekan **Gabungkan**.',
    ],
    questions: [
      ['Harus diisi satu-satu?', 'Tidak. Terisi sendiri dari kasir dan pesanan.'],
      ['Salah menggabungkan?', 'Tekan **Pisahkan**. Riwayatnya kembali seperti semula.'],
    ],
  },
} satisfies Record<string, Topic>
