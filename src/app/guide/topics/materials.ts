import type { Topic } from '../topic'

export const materialTopics = {
  receiveFabric: {
    title: 'Catat kain yang datang',
    places: ['receiveFabric'],
    steps: [
      'Tekan **Terima bahan**.',
      'Pilih bahannya. Semua warnanya langsung muncul.',
      'Isi jumlah dan harga warna yang datang saja.',
      'Pilih **Supplier**, lalu pilih **Tunai** atau **Tempo**.',
      'Tekan **Simpan**. Sisa kainnya langsung bertambah.',
    ],
    questions: [
      [
        'Kainnya diukur meter?',
        'Pilih **Meter** di **Diukur dalam**. Aplikasi mengubahnya ke yard.',
      ],
      [
        'Bahannya belum ada di daftar?',
        'Tekan **Daftarkan** di baris itu, lalu lengkapi.',
      ],
      ['Ada datanya di Excel?', 'Tekan **Tempel dari Excel**, lalu tempel barisnya.'],
      [
        'Salah catat?',
        'Buka pembeliannya, tekan **Batalkan pembelian**, lalu catat lagi.',
      ],
    ],
  },
  newFabric: {
    title: 'Tambah bahan dan warna baru',
    places: ['newFabric'],
    steps: [
      'Buka **Bahan**, tekan **Tambah bahan**.',
      'Isi **Nama bahan**, **Supplier**, dan **Jenis bahan**.',
      'Cek **Singkatan**. Ini 3 huruf di belakang kode model.',
      'Pilih warnanya, lalu tekan **Simpan**.',
    ],
    questions: [
      ['Menambah warna di bahan lama?', 'Buka bahannya, tekan **Tambah warna**.'],
      ['Yard atau panel?', 'Pilih sesuai cara supplier menjualnya.'],
      ['Warnanya tidak ada di pilihan?', 'Minta admin menambahnya di **Warna**.'],
    ],
  },
  fabricStock: {
    title: 'Lihat sisa kain',
    places: ['fabrics', 'fabricLots'],
    steps: [
      'Buka **Bahan**. Sisanya ada di tiap baris.',
      'Tekan bahannya untuk melihat **Sisa per warna**.',
      'Buka **Bahan masuk** untuk melihat kapan kain datang dan sisa tiap kiriman.',
    ],
    questions: [
      [
        'Sisa di aplikasi beda dengan rak?',
        'Cek kain datang dan potongan yang belum dicatat. Dua itu penyebab paling sering.',
      ],
      ['Kain mana yang dipakai duluan?', 'Yang datang paling lama.'],
      [
        'Modalnya tidak kelihatan?',
        'Cuma tampil untuk yang punya izin **Lihat HPP dan modal bahan**.',
      ],
    ],
  },
  cutFabrics: {
    title: 'Isi kain untuk potongan dari Doubleco',
    places: ['cutFabrics'],
    steps: [
      'Tekan **potongan belum diisi kainnya** di **Menunggu**.',
      'Isi kain yang terpakai di tiap kode.',
      'Warnanya lebih dari satu? Isi juga hasil potong tiap warna.',
      'Tekan **Simpan**. Banyak kode bisa sekali simpan.',
    ],
    questions: [
      [
        'Kenapa harus diisi?',
        'Doubleco tidak mencatat kain. Tanpa ini, sisa kain dan HPP-nya salah.',
      ],
      [
        'Warnanya tidak ada?',
        'Catat dulu kainnya di **Terima bahan** atau **Stok awal**.',
      ],
      [
        'Di buku tertulis 350 cm untuk 4 baju?',
        'Isi **Terpakai** 350, **Satuan** cm, dan **Untuk berapa baju** 4. Totalnya dihitung sendiri ke yard untuk semua hasil potong.',
      ],
      ['Belum tahu semuanya?', 'Isi yang tahu saja. Sisanya tetap menunggu.'],
    ],
  },
  fabricOpenings: {
    title: 'Isi kain yang sudah ada sebelum pakai aplikasi',
    places: ['fabricOpenings', 'newFabricOpening'],
    steps: [
      'Buka **Stok awal bahan**, tekan **Isi stok awal**.',
      'Pilih bahannya, isi sisa tiap warna.',
      'Isi harganya kalau tahu.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Harganya belum tahu?',
        'Kosongkan dulu. Nanti buka catatannya, tekan **Isi harga**.',
      ],
      [
        'Kain baru datang diisi di sini?',
        'Jangan. Kain baru dicatat di **Terima bahan**.',
      ],
      ['Terisi dua kali?', 'Buka yang salah, tekan **Batalkan stok awal**.'],
    ],
  },
  buySupply: {
    title: 'Catat alat yang dibeli',
    places: ['buySupply', 'supplyPurchases', 'newSupply'],
    steps: [
      'Tekan **Beli alat**.',
      'Isi alat, jumlah, dan **Total harga** di tiap baris.',
      'Pilih **Supplier**, lalu pilih **Tunai** atau **Tempo**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Isi harga satuan atau total?',
        'Total satu baris. Harga satuannya terhitung sendiri.',
      ],
      ['Alatnya belum ada?', 'Tekan **Daftarkan** di baris itu.'],
      [
        'Salah catat?',
        'Buka **Pembelian alat**, tekan notanya, lalu **Batalkan pembelian**.',
      ],
    ],
  },
  useSupply: {
    title: 'Catat alat yang dipakai',
    places: ['useSupply', 'supplyUsages'],
    steps: [
      'Tekan **Catat pemakaian alat**.',
      'Pilih kodenya dan alatnya.',
      'Isi **Per baju**, misal kancing 6. Jumlahnya terhitung sendiri.',
      'Kode lain sama? Tekan **Samakan ke kode lain**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Untuk apa dicatat?',
        'Supaya biaya kancing, benang, dan lainnya masuk HPP kode itu.',
      ],
      ['Tahunya cuma totalnya?', 'Isi **Jumlah** saja.'],
      ['Salah isi?', 'Buka kodenya di **Produk**, lalu tekan **Batalkan pemakaian**.'],
    ],
  },
  supplies: {
    title: 'Lihat alat yang mau habis',
    places: ['supplies'],
    steps: [
      'Buka **Alat**.',
      'Tekan **Filter**, pilih **Menipis**.',
      'Tekan alatnya untuk melihat pembelian dan pemakaiannya.',
    ],
    questions: [
      [
        'Kapan disebut menipis?',
        'Kalau sisanya sudah sampai **Batas minimum**. Isi batasnya di alat itu.',
      ],
      ['Sisanya tidak cocok?', 'Cek pembelian dan pemakaian yang belum dicatat.'],
    ],
  },
  supplyOpenings: {
    title: 'Isi alat yang sudah ada sebelum pakai aplikasi',
    places: ['supplyOpenings', 'newSupplyOpening'],
    steps: [
      'Buka **Stok awal alat**, tekan **Isi stok awal**.',
      'Isi sisa tiap alat dan **Harga satuan**.',
      'Tekan **Simpan**.',
    ],
    questions: [
      [
        'Harganya belum tahu?',
        'Kosongkan dulu. Nanti buka catatannya, tekan **Isi harga**.',
      ],
      ['Alat baru dibeli diisi di sini?', 'Jangan. Catat di **Beli alat**.'],
    ],
  },
  suppliers: {
    title: 'Tambah dan lihat supplier',
    places: ['suppliers', 'newSupplier'],
    steps: [
      'Buka **Supplier**, tekan **Tambah supplier**.',
      'Isi nama dan nomor HP-nya, lalu tekan **Simpan**.',
      'Tekan supplier untuk melihat bahan, pembelian, dan temponya.',
    ],
    questions: [
      [
        'Lagi catat bahan, suppliernya belum ada?',
        'Tambahkan langsung dari pilihan **Supplier**. Isian tidak hilang.',
      ],
      ['Suppliernya sudah tidak dipakai?', 'Buka suppliernya, tekan **Arsipkan**.'],
    ],
  },
} satisfies Record<string, Topic>
