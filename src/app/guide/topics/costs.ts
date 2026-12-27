import type { Topic } from '../topic'

export const costTopics = {
  costs: {
    title: 'Baca HPP tiap kode',
    places: ['productCosts'],
    steps: [
      'Buka **Produk**, lalu **HPP**.',
      'Tekan kodenya untuk melihat rinciannya: kain, alat, upah, dan biaya tetap.',
      'Ada tulisan **Belum lengkap**? Tekan **Isi** di baris yang kosong.',
      'Mau mengisi atau mengubah? Tekan **Isi HPP**.',
    ],
    questions: [
      ['Apa itu HPP?', 'Biaya membuat 1 pcs barang.'],
      [
        'Beda **Sementara** dan **Final**?',
        'Final artinya semua barangnya sudah selesai. Kalau ada yang rusak, biayanya tampil sebagai **Barang rusak**.',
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
  setCosts: {
    title: 'Isi HPP satu kode',
    places: [],
    roles: 'set_cost',
    steps: [
      'Buka **Produk**, lalu **HPP**. Tekan kodenya, lalu **Isi HPP**.',
      'Lihat bagian **Dari catatan**. Itu terisi sendiri, tidak perlu diketik lagi.',
      'Tekan **Tambah kain atau puring**. Ketik seperti di buku potongan: terpakai berapa, untuk berapa baju, dan harga per yard.',
      'Ketik juga yang lain kalau belum ada: alat, aksesoris, bordir, dan upah.',
      'Totalnya langsung kelihatan di bawah. Tekan **Simpan**.',
      'Kode lain sama isinya? Tekan **Salin ke kode lain**.',
    ],
    questions: [
      [
        'Sudah kuketik, lalu dicatat juga. Dihitung dua kali?',
        'Tidak. Yang tercatat selalu menang. Ketikan cuma mengisi yang belum ada.',
      ],
      [
        'Di buku tertulis cm atau meter?',
        'Pilih di **Diukur dalam**. Dihitung sendiri ke yard. 1 yard itu 91,44 cm.',
      ],
      [
        'Harganya naik?',
        'Buka lagi, ganti angkanya, lalu simpan. Yang lama ada di **Riwayat**.',
      ],
      [
        'Cuma tahu HPP totalnya?',
        'Isi di **Sudah tahu HPP-nya?**. Dipakai sampai semua bagiannya terisi.',
      ],
      [
        'Kancing atau plastiknya diketik di tiap kode?',
        'Tidak perlu. Isi sekali di **Harga dasar**, lalu masuk ke semua kode.',
      ],
    ],
  },
  fillCosts: {
    title: 'Isi HPP banyak kode sekaligus',
    places: ['costSheet'],
    steps: [
      'Buka **Produk**, lalu **HPP**. Tekan **Isi HPP banyak kode**.',
      'Tekan tombol tambah kode yang belum lengkap, atau ketik kodenya. Bisa ditempel dari Excel.',
      'Isi upah dan lainnya per baju. Yang tertulis **Ada** dilewati saja. Tidak pakai alat? Pilih **Tidak pakai**. Tidak pakai finishing? Isi 0.',
      'Kain dan puring diisi di tabel **Kain dan puring**: terpakai berapa, untuk berapa baju. Persis seperti buku potongan.',
      'Cuma tahu totalnya? Isi **HPP per pcs** saja.',
      'Tekan **Simpan**.',
    ],
    questions: [
      ['HPP per pcs isinya apa?', 'Bahan, alat, dan upah. Biaya tetap dihitung sendiri.'],
      ['Kotaknya kukosongkan?', 'Isinya yang sekarang tidak berubah.'],
      [
        'Kenapa ada yang tertulis **Ada**?',
        'Biayanya sudah tercatat, jadi tidak perlu diketik.',
      ],
    ],
  },
  standardCosts: {
    title: 'Atur harga dasar alat dan aksesoris',
    places: ['standardCosts'],
    steps: [
      'Buka **Produk**, lalu **HPP**. Tekan **Harga dasar**.',
      'Isi **Harga satuan** untuk plastik, hangtag, label, dan lainnya.',
      'Isi **Jumlah per baju**. Kosongkan kalau tiap model beda, misal kancing.',
      'Pilih **Semua kode** atau **Mulai tanggal potong**.',
      'Tekan **Simpan**. Langsung masuk ke HPP.',
    ],
    questions: [
      [
        'Harganya naik?',
        'Ganti harganya, lalu pilih **Mulai tanggal potong**. HPP kode lama tidak berubah.',
      ],
      [
        'Satu kode pakai jumlah yang beda?',
        'Ganti di **Isi HPP** kode itu. Yang lain tetap ikut harga dasar.',
      ],
      [
        'Alatnya sudah dicatat pemakaiannya?',
        'Yang dipakai catatannya, jadi tidak dihitung dua kali.',
      ],
    ],
  },
} satisfies Record<string, Topic>
