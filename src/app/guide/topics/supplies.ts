import type { Topic } from '../topic'

export const supplyTopics = {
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
      ['Alatnya belum ada?', 'Tekan **Daftarkan** di bawah tabel, lalu lengkapi.'],
      [
        'Salah catat?',
        'Buka **Pembelian alat**, tekan notanya. Cuma angkanya: **Betulkan pembelian**. Semuanya: **Batalkan pembelian**.',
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
      ['Angkanya salah ketik?', 'Buka catatannya, tekan **Betulkan stok awal**.'],
    ],
  },
} satisfies Record<string, Topic>
