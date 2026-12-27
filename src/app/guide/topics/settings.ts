import type { Topic } from '../topic'

export const settingsTopics = {
  brand: {
    title: 'Atur nama, warna, dan alamat',
    places: ['brand'],
    steps: [
      'Buka **Pengaturan**, lalu **Pengaturan brand**.',
      'Ganti nama, warna, alamat, atau nomor WhatsApp.',
      'Tulis pesan bawah struk di **Catatan kaki dokumen**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Staf sering keluar sendiri?',
        'Ganti waktunya di **Keluar sendiri kalau tidak dipakai**.',
      ],
      [
        'Mau diingatkan kalau jahitan kelamaan?',
        'Isi Batas hari di penjahit di halaman ini. Kartu yang lewat muncul di **Menunggu**.',
      ],
      ['Awalan nomor diganti, nomor lama ikut berubah?', 'Tidak. Cuma nomor yang baru.'],
    ],
  },
  locations: {
    title: 'Tambah toko atau gudang',
    places: ['locations'],
    steps: [
      'Buka **Pengaturan**, lalu **Lokasi**.',
      'Tekan **Tambah lokasi**, isi nama dan jenisnya.',
      'Tekan **Simpan**.',
      'Untuk toko, atur rekening transfer dan QRIS di bagian **Pembayaran**.',
    ],
    questions: [
      [
        'Gudang bahan atau gudang barang jadi?',
        '**Gudang bahan** untuk kain dan alat. **Gudang barang jadi** untuk gamis yang siap jual.',
      ],
      [
        'Tokonya tutup?',
        'Buka lokasinya, tekan **Arsipkan**. Catatan lamanya tetap ada.',
      ],
    ],
  },
  cashAccounts: {
    title: 'Tambah laci kasir dan rekening',
    places: ['cashAccounts'],
    steps: [
      'Buka **Pengaturan**, lalu **Akun kas**.',
      'Tekan **Tambah akun kas**, pilih **Laci kasir** atau **Rekening bank**.',
      'Laci kasir: pilih tokonya.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Kasir tidak bisa jual tunai?',
        'Toko itu belum punya **Laci kasir**. Tambahkan di sini.',
      ],
      ['Uangnya mulai dari nol?', 'Isi uang yang sudah ada lewat **Isi saldo awal**.'],
    ],
  },
  sizes: {
    title: 'Atur ukuran',
    places: ['sizes'],
    steps: [
      'Buka **Pengaturan**, lalu **Ukuran**.',
      'Tekan **Tambah ukuran**, isi namanya.',
      'Tekan **Atur urutan** untuk mengganti urutannya.',
    ],
    questions: [
      [
        'Ukuran lama tidak dipakai lagi?',
        'Buka ukurannya, tekan **Arsipkan**. Barang lamanya tidak berubah.',
      ],
    ],
  },
  cutters: {
    title: 'Tambah tukang potong',
    places: ['cutters'],
    steps: [
      'Buka **Pengaturan**, lalu **Tukang potong**.',
      'Tekan **Tambah tukang potong**, isi namanya.',
      'Cek **Inisial**. Ini huruf depan kode model.',
      'Tekan **Simpan**, lalu isi rekeningnya di **Rekening dan kasbonnya**.',
    ],
    questions: [
      ['Inisialnya sudah dipakai orang lain?', 'Pakai 2 huruf, misal Ha.'],
      ['Upahnya dibayar di mana?', 'Di **Bayar upah**, bareng penjahit tiap Sabtu.'],
    ],
  },
  sewingRates: {
    title: 'Atur upah jahit',
    places: ['wageRates', 'workshops'],
    steps: [
      'Buka **Pengaturan**, lalu **Upah jahit**.',
      'Tekan **Ubah**, isi upah **S (mudah)**, **M (sedang)**, dan **L (susah)**.',
      'Pilih **Berlaku mulai**, lalu tekan **Simpan**.',
      'Tempat jahit luar punya harga sendiri di **Tempat jahit luar**.',
    ],
    questions: [
      [
        'Angkanya salah ketik?',
        'Tekan **Betulkan** di daftar upahnya. **Ubah** dipakai kalau upahnya memang naik.',
      ],
      [
        'Kartu yang sudah dibuat ikut naik?',
        'Tidak. Kartu memakai upah pada hari kartunya dibuat.',
      ],
      [
        'Satu model upahnya khusus?',
        'Buka kodenya, bagian **Upah**, isi upah khususnya.',
      ],
    ],
  },
  finishingRates: {
    title: 'Atur pekerjaan dan upah finishing',
    places: ['finishingTasks', 'finishingRates'],
    steps: [
      'Buka **Pengaturan**, lalu **Pekerjaan finishing**. Tambah pekerjaannya, misal setrika.',
      'Buka **Upah finishing**, isi upah tiap pekerjaan.',
      'Model yang lebih susah? Isi di **Khusus model**.',
      'Pilih **Berlaku mulai**, lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Angkanya salah ketik?',
        'Tekan **Betulkan** di daftar upahnya. **Ubah umum** dipakai kalau upahnya memang naik.',
      ],
      [
        'Pekerjaan yang sudah dicatat ikut berubah?',
        'Tidak. Yang sebelum tanggal berlaku tetap.',
      ],
      ['Upahnya nol di laporan?', 'Upah pekerjaan itu belum diisi.'],
    ],
  },
  cuttingRates: {
    title: 'Atur upah potong',
    places: ['cuttingRates'],
    steps: [
      'Buka **Pengaturan**, lalu **Upah potong**.',
      'Isi upah per pcs untuk tiap jumlah gelaran.',
      'Pilih **Berlaku mulai**, lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Angkanya salah ketik?',
        'Tekan **Betulkan** di daftar upahnya. **Ubah** dipakai kalau upahnya memang naik.',
      ],
      ['Cara hitungnya?', 'Upah untuk jumlah gelaran itu, dikali semua hasil potongnya.'],
      [
        'Potongan lama ikut dibayar?',
        'Tidak. Yang sebelum tanggal pertama cuma dihitung di HPP.',
      ],
    ],
  },
  fixedCosts: {
    title: 'Atur biaya tetap di HPP',
    places: ['fixedCosts'],
    steps: [
      'Buka **Pengaturan**, lalu **Biaya tetap**. Tekan **Ubah**.',
      'Isi nama biaya, total setahun, dan perkiraan pcs setahun.',
      'Atau langsung isi **Per pcs**.',
      'Pilih **Berlaku mulai**, lalu tekan **Simpan**.',
    ],
    questions: [
      [
        'Apa saja yang diisi?',
        'Yang sama untuk semua model: gaji, listrik, sewa. Kain, alat, dan upah sudah terhitung sendiri.',
      ],
      ['Biayanya naik?', 'Tekan **Ubah**, isi yang baru, dan pilih tanggal mulainya.'],
      [
        'HPP kode lama ikut berubah?',
        'Cuma yang dipotong mulai tanggal itu. Yang HPP-nya sudah final perlu **Hitung ulang yang sudah final**.',
      ],
    ],
  },
  names: {
    title: 'Tambah warna, jenis bahan, dan pilihan lain',
    places: ['colors', 'fabricTypes', 'supplyTypes', 'rejectReasons'],
    steps: [
      'Buka **Pengaturan**, pilih daftarnya. Misal **Warna** atau **Alasan reject**.',
      'Tekan tombol tambah, isi namanya.',
      'Tekan **Simpan**. Langsung muncul di pilihan.',
    ],
    questions: [
      [
        'Salah ketik nama?',
        'Buka datanya, betulkan, lalu tekan **Simpan**. Semua catatan ikut nama yang baru.',
      ],
      [
        'Bisa dihapus?',
        'Tidak, tapi bisa di-**Arsipkan** supaya tidak muncul di pilihan.',
      ],
      [
        'Apa bedanya **Salah jahit** dan **Bukan salah jahit**?',
        'Yang salah jahit dan rusak permanen bisa jadi usulan potongan upah.',
      ],
    ],
  },
} satisfies Record<string, Topic>
