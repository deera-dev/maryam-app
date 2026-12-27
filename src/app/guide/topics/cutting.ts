import type { Topic } from '../topic'

export const cuttingTopics = {
  production: {
    title: 'Lihat barang sedang di mana',
    places: ['production'],
    steps: [
      'Buka **Produksi**. Yang tampil **Semua kode**.',
      'Tekan tahapnya, misal **Di penjahit** atau **Di finishing**.',
      'Centang beberapa kode kalau mau dikerjakan sekali jalan.',
      'Tekan tombol di bawah. Isinya langkah berikutnya untuk kode itu.',
    ],
    questions: [
      [
        'Kodenya ada di dua tahap?',
        'Bisa. Sebagian barangnya sudah maju, sebagian belum.',
      ],
      [
        'Tombol di bawah tidak muncul?',
        'Pilih satu tahap dulu, lalu centang kodenya. Tombolnya cuma ada kalau itu tugasmu.',
      ],
    ],
  },
  workOrders: {
    title: 'Bikin kartu WO',
    places: ['workOrders', 'newWorkOrder'],
    roles: ['cutting', 'fabric_warehouse'],
    steps: [
      'Buka **Kartu WO**, tekan **Bikin WO**.',
      'Pilih tukang potong, bahan utama, dan ukurannya.',
      'Beda dari sampel? Pilih **Ada perubahan**, lalu tulis perubahannya.',
      'Tekan **Tambah foto sampel** kalau ada fotonya.',
      'Tekan **Simpan**, lalu **Cetak kartu**.',
    ],
    questions: [
      [
        'Kodenya dari mana?',
        'Dibuat sendiri: inisial tukang potong, nomor urut, dan singkatan kain. Misal W-012-WLF.',
      ],
      [
        'Harus bikin WO dulu baru potong?',
        'Tidak wajib. Tapi kalau ada WO, hasil potong tinggal isi jumlahnya.',
      ],
      ['Mirip WO kemarin?', 'Buka WO itu, tekan **Bikin WO yang mirip**.'],
      [
        'Tidak jadi dipotong?',
        'Buka WO-nya, tekan **Batalkan WO**. Buang kartu yang sudah dicetak.',
      ],
    ],
  },
  recordCutting: {
    title: 'Catat hasil potong',
    places: ['recordCutting'],
    steps: [
      'Tekan **Catat potong**.',
      'Ada WO-nya? Tekan **Ambil dari kartu WO**. Kalau tidak, pilih tukang potongnya.',
      'Isi kain yang terpakai, per warna.',
      'Isi hasil potong tiap ukuran.',
      'Isi jumlah gelaran. Boleh menyusul.',
      'Tekan **Simpan**. Kodenya langsung jadi.',
    ],
    questions: [
      [
        'Di buku tertulis 350 cm untuk 4 baju?',
        'Pilih **Cm**, isi **Untuk berapa baju** dengan 4, lalu 350 di warnanya. Setelah hasil potong diisi, totalnya dihitung sendiri ke yard.',
      ],
      [
        'Kain sisa sedikit, tidak cukup?',
        'Aplikasi mengambil dari kiriman paling lama dulu, lalu kiriman berikutnya. Kalau tetap kurang, muncul tulisan sisanya.',
      ],
      [
        'Muncul "Kain ini sudah habis"?',
        'Kain yang datang belum dicatat. Minta gudang bahan mencatatnya di **Terima bahan**.',
      ],
      [
        'Apa itu gelaran?',
        'Berapa kali kainnya digelar. Upah potong dihitung dari situ.',
      ],
      [
        'Warna dan ukuran beda jumlah?',
        'Tulis jumlah tiap warna di tiap ukuran. Yang tidak ada dikosongkan.',
      ],
    ],
  },
  correctCutting: {
    title: 'Betulkan hasil potong yang salah',
    places: [],
    roles: ['cutting', 'fabric_warehouse'],
    steps: [
      'Buka **Produk**, lalu tekan kodenya.',
      'Buka **Potongan**, tekan **Betulkan potongan**.',
      'Ganti angka yang salah, lalu isi **Alasan**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Yang salah tukang potong atau kainnya?',
        'Itu tidak bisa dibetulkan. Tekan **Batalkan potongan**, lalu catat lagi.',
      ],
      [
        'Tombolnya tidak ada?',
        'Lewat 15 menit, minta owner atau yang punya izin **Batalkan transaksi**.',
      ],
      [
        'Kartu jahitnya sudah dibuat?',
        'Tetap bisa dibetulkan. Jumlah di kartunya dibetulkan di **Kartu jahit**.',
      ],
    ],
  },
  fillSpreads: {
    title: 'Isi jumlah gelaran',
    places: ['fillSpreads'],
    steps: [
      'Tekan **Cari**, ketik "gelaran", lalu buka **Isi gelaran**.',
      'Ketik jumlah gelaran di tiap kode.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Untuk apa?',
        'Untuk menghitung upah tukang potong. Tanpa ini, upahnya belum masuk gajian Sabtu.',
      ],
      ['Belum tahu semuanya?', 'Isi yang tahu saja. Yang kosong tidak disimpan.'],
      ['Terlambat diisi?', 'Upahnya masuk gajian berikutnya.'],
      ['Salah isi?', 'Ubah lewat **Betulkan potongan** di kode itu.'],
    ],
  },
  besideDoubleco: {
    title: 'Pakai Doubleco? Ini yang tetap di Maryam',
    places: [],
    roles: ['cutting', 'sewing', 'fabric_warehouse'],
    steps: [
      'WO, kartu jahit, setoran, periksa, kasbon, dan gajian boleh diisi di Doubleco atau di Maryam. Cukup di salah satu.',
      'Bagian potong: isi jumlah gelaran di Maryam, lewat **Isi gelaran**.',
      'Gudang bahan: isi kain yang terpakai di Maryam, lewat **Isi kain potongan**.',
      'Finishing, stok, dan kirim barang semuanya di Maryam.',
    ],
    questions: [
      [
        'Kalau sudah dicatat di Doubleco, dicatat lagi di Maryam?',
        'Jangan. Datanya sama, jadi langsung kelihatan di dua-duanya.',
      ],
      [
        'WO dibuat di Maryam, kartunya di Doubleco?',
        'Bisa. Isi dulu S, M, atau L di Doubleco sebelum bikin kartunya.',
      ],
      [
        'Muncul "Orang lain barusan menyimpan catatan yang sama"?',
        'Temanmu sudah mencatatnya. Kalau memang ada dua, catat lagi setelah 5 menit.',
      ],
      ['Jumlah potongnya salah?', 'Kalau dihitung di Maryam, betulkan di Maryam.'],
    ],
  },
} satisfies Record<string, Topic>
