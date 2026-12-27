import type { Topic } from '../topic'

export const generalTopics = {
  home: {
    title: 'Beranda dan daftar Menunggu',
    places: [],
    roles: 'everyone',
    steps: [
      'Tombol paling besar di **Beranda** adalah tugas utamamu.',
      'Lihat **Menunggu**. Itu pekerjaan yang belum beres.',
      'Tekan barisnya. Halaman yang perlu dikerjakan langsung terbuka.',
      'Tugas lain ada di bawahnya, atau di **Menu**.',
    ],
    questions: [
      [
        'Kenapa menuku beda dengan temanku?',
        'Menu mengikuti peran. Yang tampil cuma yang boleh kamu buka.',
      ],
      [
        'Angka di Menunggu tidak hilang?',
        'Angkanya hilang sendiri setelah pekerjaannya selesai dicatat.',
      ],
      [
        'Punya dua tugas, bisa?',
        'Bisa. Minta owner atau admin menambah peran di akunmu.',
      ],
    ],
  },
  search: {
    title: 'Cari apa saja',
    places: [],
    roles: 'everyone',
    steps: [
      'Tekan **Cari** di bawah.',
      'Ketik kode, nama, nomor, atau yang mau dikerjakan. Misal "kasbon".',
      'Tekan hasilnya untuk membukanya.',
    ],
    questions: [
      [
        'Salah ketik sedikit, ketemu?',
        'Biasanya ketemu. Kalau tidak, ketik kata yang lebih pendek.',
      ],
      ['Harga dan nomor HP bisa dicari?', 'Tidak. Cari namanya atau kodenya.'],
      ['Di laptop ada cara cepat?', 'Ada. Tekan Ctrl dan K bersamaan.'],
    ],
  },
  lists: {
    title: 'Cari, saring, dan unduh daftar',
    places: [],
    roles: 'everyone',
    steps: [
      'Ketik di kotak cari di atas daftar.',
      'Tekan **Filter** untuk menyaring, misal tanggal atau status.',
      'Tekan tombol urutan di sebelahnya, misal **Terbaru**, untuk mengganti urutan.',
      'Tekan **Unduh** kalau mau filenya. Buka dengan Excel.',
    ],
    questions: [
      [
        'Datanya hilang?',
        'Cek dulu filternya. Tekan **Hapus filter** supaya semua tampil lagi.',
      ],
      [
        'Mau tampilan kartu, bukan tabel?',
        'Tekan **Daftar**. Untuk kembali, tekan **Tabel**.',
      ],
      [
        'Tombol Unduh tidak ada?',
        'Tidak semua daftar punya. Yang ada cuma di daftar yang sering dibutuhkan.',
      ],
    ],
  },
  drafts: {
    title: 'Lanjutkan isian yang belum disimpan',
    places: ['drafts'],
    steps: [
      'Isian tersimpan sendiri waktu kamu mengetik.',
      'Buka lagi formulirnya, isiannya masih ada.',
      'Atau buka **Akun**, lalu **Draf**, dan pilih yang mau dilanjutkan.',
      'Mau mulai dari kosong? Tekan **Mulai baru**.',
    ],
    questions: [
      [
        'Draf sudah masuk stok atau kas?',
        'Belum. Baru dihitung setelah kamu tekan **Simpan**.',
      ],
      [
        'Draf teman bisa kulanjutkan?',
        'Bisa, kalau kamu boleh membuka bagian itu. Kalau sedang diisi orangnya, tekan **Ambil alih**.',
      ],
      ['Sampai kapan disimpan?', '14 hari sejak terakhir diisi.'],
    ],
  },
  undo: {
    title: 'Salah simpan',
    places: [],
    roles: 'everyone',
    steps: [
      'Buka catatan yang salah. Cari lewat **Cari** kalau lupa tempatnya.',
      'Tekan tombol batalkan, misal **Batalkan pembelian**.',
      'Isi **Alasan**, lalu tekan tombol batalkan sekali lagi.',
      'Catat ulang yang benar.',
    ],
    questions: [
      [
        'Tombol batalkan tidak ada?',
        'Catatan sendiri bisa dibatalkan 15 menit sejak disimpan. Lewat dari itu, minta owner atau orang yang punya izin **Batalkan transaksi**.',
      ],
      [
        'Cuma angka atau suppliernya yang salah?',
        'Tidak perlu dibatalkan. Tekan **Betulkan pembelian**, **Betulkan stok awal**, atau **Betulkan utang lama**.',
      ],
      ['Stok dan uangnya bagaimana?', 'Kembali sendiri seperti sebelum dicatat.'],
      ['Catatannya terhapus?', 'Tidak. Tetap ada dengan tanda **Dibatalkan**.'],
      ['Siapa yang membatalkan kelihatan?', 'Ya. Nama, jam, dan alasannya tercatat.'],
    ],
  },
  reportProblem: {
    title: 'Laporkan masalah',
    places: ['reportProblem'],
    steps: [
      'Buka **Akun**, tekan **Laporkan masalah**.',
      'Tulis apa yang terjadi, singkat saja.',
      'Tekan **Kirim**.',
    ],
    questions: [
      [
        'Perlu kirim foto layar?',
        'Tidak. Halaman terakhir yang kamu buka ikut terkirim.',
      ],
      [
        'Sudah dibetulkan atau belum?',
        'Kamu dapat kabar di lonceng kalau sudah selesai. Cek juga di **Laporan yang dikirim**.',
      ],
    ],
  },
} satisfies Record<string, Topic>
