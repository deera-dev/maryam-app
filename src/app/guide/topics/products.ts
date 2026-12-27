import type { Topic } from '../topic'

export const productTopics = {
  products: {
    title: 'Lihat produk dan stoknya',
    places: ['products'],
    steps: [
      'Buka **Produk**.',
      'Cari kodenya, lalu tekan fotonya.',
      'Buka **Stok** untuk melihat sisa per warna, ukuran, dan tempat.',
    ],
    questions: [
      ['Kodenya tidak ada?', 'Kode muncul setelah hasil potongnya dicatat.'],
      [
        'Tertulis "Belum masuk stok"?',
        'Barangnya belum diterima gudang. Lihat sedang di mana lewat **Semua kode**.',
      ],
      ['Arti "seri lengkap"?', 'Satu ukuran dengan semua warnanya, masing-masing 1 pcs.'],
    ],
  },
  productPhotos: {
    title: 'Pasang foto produk',
    places: [],
    roles: ['distribution'],
    steps: [
      'Buka **Produk**, lalu tekan kodenya.',
      'Tekan **Tambah foto**.',
      'Ambil foto, atau pilih dari galeri.',
    ],
    questions: [
      ['Fotonya salah?', 'Tekan **Ganti foto**, atau **Lepas foto** untuk menghapusnya.'],
      [
        'Ada kode lain yang modelnya sama?',
        'Tekan **Salin dari kode lain**. Foto dan harganya ikut tersalin.',
      ],
      ['Fotonya tidak bisa dibuka?', 'Pakai foto JPG atau PNG.'],
    ],
  },
  prices: {
    title: 'Isi harga jual',
    places: ['priceList'],
    steps: [
      'Buka **Produk**, tekan **Isi harga jual**.',
      'Tekan tombol tambah kode tanpa harga. Semua yang belum ada harganya masuk ke tabel.',
      'Isi harga per pcs untuk tiap ukuran.',
      'Harganya sama semua? Isi baris 1, lalu tekan **Isi baris kosong seperti baris 1**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Harga seri diisi di mana?',
        'Tidak perlu. Harga seri dihitung dari harga per pcs.',
      ],
      ['Kotaknya kukosongkan?', 'Harga yang lama tidak berubah.'],
      ['Harga di struk lama ikut berubah?', 'Tidak. Hanya penjualan berikutnya.'],
      ['Siapa yang boleh mengisi?', 'Owner, dan staf yang diberi izin **Ubah harga**.'],
    ],
  },
  costs: {
    title: 'Baca HPP tiap kode',
    places: ['productCosts'],
    steps: [
      'Buka **Produk**, lalu **HPP**.',
      'Tekan kodenya untuk melihat rinciannya: kain, alat, upah, dan biaya tetap.',
      'Ada tulisan **Belum lengkap**? Tekan **Isi** di baris yang kosong.',
      'Model pakai puring atau bordir? Tekan **Atur biaya model**.',
    ],
    questions: [
      ['Apa itu HPP?', 'Biaya membuat 1 pcs barang.'],
      [
        'Beda **Sementara** dan **Final**?',
        'Sementara dibagi semua hasil potong. Final dibagi barang yang lolos saja, setelah semuanya selesai.',
      ],
      [
        'Kenapa belum lengkap?',
        'Ada biaya yang belum dicatat, misal gelaran, alat, atau harga stok awal.',
      ],
      [
        'Siapa yang bisa melihat?',
        'Owner, dan staf yang diberi izin **Lihat HPP dan modal bahan**.',
      ],
    ],
  },
  fillCosts: {
    title: 'Isi HPP banyak kode sekaligus',
    places: ['costSheet'],
    steps: [
      'Buka **Produk**, lalu **HPP**. Tekan **Isi HPP banyak kode**.',
      'Tekan tombol tambah kode yang belum lengkap, atau ketik kodenya.',
      'Isi **HPP per pcs** kalau rinciannya tidak pernah dicatat.',
      'Tidak pakai alat atau finishing? Pilih **Tidak pakai**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['HPP per pcs isinya apa?', 'Bahan, alat, dan upah. Biaya tetap dihitung sendiri.'],
      ['Kotaknya kukosongkan?', 'Isinya yang sekarang tidak berubah.'],
    ],
  },
  goodsMinimums: {
    title: 'Dapat peringatan stok menipis',
    places: [],
    steps: [
      'Buka **Produk**, tekan kodenya, lalu **Stok**.',
      'Tekan **Atur batas minimum**, isi angka per ukuran.',
      'Tekan **Simpan**. Kalau sisanya tinggal segitu, kodenya ditandai **Menipis**.',
    ],
    questions: [
      ['Harus semua kode?', 'Tidak. Yang dikosongkan tidak akan diingatkan.'],
      ['Yang dihitung stok mana?', 'Semua gudang dan toko dijumlah.'],
      ['Lihat yang menipis di mana?', 'Di **Menunggu**, atau **Filter** di **Produk**.'],
    ],
  },
  stockCounts: {
    title: 'Hitung stok (opname)',
    places: ['stockCounts', 'newStockCount'],
    steps: [
      'Buka **Stok opname**, tekan **Mulai opname**.',
      'Pilih **Lokasi**, lalu tekan **Simpan**.',
      'Tekan **Hitung kode model**, pilih kodenya, isi jumlah yang ada di rak.',
      'Ulangi untuk kode lain.',
      'Selesai? Admin atau owner menekan **Selesaikan opname**.',
    ],
    questions: [
      ['Barangnya tidak ada sama sekali?', 'Isi 0. Jangan dikosongkan.'],
      ['Harus semua kode sekaligus?', 'Tidak. Hanya kode yang dihitung yang berubah.'],
      ['Stoknya berubah kapan?', 'Setelah opname diselesaikan. Sebelum itu, stok tetap.'],
      ['Salah hitung?', 'Tekan **Hitung ulang** di kode itu.'],
    ],
  },
  stockMovements: {
    title: 'Lihat barang keluar masuk',
    places: ['stockMovements'],
    steps: [
      'Buka **Keluar masuk stok**.',
      'Cari kodenya, atau tekan **Filter** untuk memilih tempat dan tanggal.',
      'Tekan barisnya untuk membuka catatan asalnya.',
    ],
    questions: [
      [
        'Stok tidak cocok dengan rak?',
        'Cari di sini siapa yang terakhir mencatat. Kalau tetap beda, lakukan **Stok opname**.',
      ],
      [
        'Bisa diubah dari sini?',
        'Tidak. Batalkan catatan asalnya, stoknya ikut berubah.',
      ],
    ],
  },
  openingStock: {
    title: 'Catat stok awal barang jadi',
    places: ['openingStock', 'newOpeningStock'],
    roles: ['distribution'],
    steps: [
      'Buka **Produk**, lalu **Stok awal**. Tekan **Catat stok awal**.',
      'Pilih **Lokasi**.',
      'Ketik kodenya. Semua warnanya langsung muncul.',
      'Isi jumlah tiap ukuran, atau tekan **Tempel dari Excel**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Dipakai kapan?',
        'Sekali saja, untuk barang yang sudah ada sebelum aplikasi ini dipakai.',
      ],
      [
        'Kodenya belum terdaftar?',
        'Tekan **Daftarkan**, lalu isi tanggal potongnya. Kalau lupa, isi kira-kira. Hanya admin dan owner yang bisa.',
      ],
      [
        'Nomor atau bahan kode lamanya salah?',
        'Buka kodenya, tekan **Betulkan kode lama**.',
      ],
      [
        'Terlanjur salah?',
        'Buka catatannya, tekan **Batalkan stok awal**, lalu catat lagi.',
      ],
    ],
  },
} satisfies Record<string, Topic>
